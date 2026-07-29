package main

import (
	"log"
	"strings"
	"time"

	"gang-ledger-backend/config"
	"gang-ledger-backend/controllers"
	"gang-ledger-backend/middleware"
	"gang-ledger-backend/models"
	"gang-ledger-backend/websocket"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	cfg := config.LoadConfig()

	var db *gorm.DB
	var err error

	if cfg.DBDriver == "postgres" || strings.HasPrefix(cfg.DBSource, "postgres://") || strings.HasPrefix(cfg.DBSource, "postgresql://") {
		log.Println("[GANG LEDGER] Connecting to PostgreSQL Cloud Database...")
		db, err = gorm.Open(postgres.Open(cfg.DBSource), &gorm.Config{})
	} else {
		log.Println("[GANG LEDGER] Connecting to SQLite Database...")
		dbSource := cfg.DBSource
		if !strings.Contains(dbSource, "?") {
			dbSource += "?_busy_timeout=10000"
		}
		db, err = gorm.Open(sqlite.Open(dbSource), &gorm.Config{})
	}

	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	log.Println("[GANG LEDGER] Migrating database schemas...")
	err = db.AutoMigrate(
		&models.Permission{},
		&models.Role{},
		&models.User{},
		&models.Member{},
		&models.MoneyTransaction{},
		&models.InventoryItem{},
		&models.InventoryLog{},
		&models.Vehicle{},
		&models.VehicleLog{},
		&models.Warehouse{},
		&models.WarehouseLog{},
		&models.Business{},
		&models.BusinessLog{},
		&models.Property{},
		&models.ActivityLog{},
		&models.Notification{},
		&models.LoginLog{},
		&models.GangVault{},
		&models.WeeklyDues{},
	)
	if err != nil {
		log.Fatalf("AutoMigrate failed: %v", err)
	}

	// Seed Initial Data
	seedDatabase(db)

	// Initialize WebSocket Hub
	hub := websocket.NewHub()
	go hub.Run()

	// Controller Setup
	ctl := controllers.NewController(db, cfg, hub)

	// Router Setup
	r := gin.Default()

	// CORS Config
	corsConfig := cors.Config{
		AllowAllOrigins:  true,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Length", "Content-Type", "Authorization", "Accept", "X-Requested-With"},
		ExposeHeaders:    []string{"Content-Length"},
		MaxAge:           12 * time.Hour,
	}
	r.Use(cors.New(corsConfig))

	// Security & Rate Limiters
	r.Use(middleware.SecurityHeaders())
	limiter := middleware.NewRateLimiter(200, time.Minute)
	r.Use(limiter.Middleware())

	// WebSocket Endpoint
	r.GET("/ws", func(c *gin.Context) {
		websocket.HandleWS(hub, c)
	})

	// API Routes
	api := r.Group("/api/v1")
	{
		// Public Auth
		api.POST("/auth/login", ctl.Login)
		api.POST("/auth/register", ctl.Register)

		// Protected Routes
		protected := api.Group("/")
		protected.Use(middleware.JWTAuth(cfg))
		{
			protected.GET("/auth/me", ctl.Profile)
			protected.PUT("/auth/me", ctl.UpdateProfile)
			protected.GET("/dashboard", ctl.GetDashboardStats)

			// Members & Roles (Boss & Miniboss Authorization)
			protected.GET("/roles", ctl.GetRoles)
			protected.GET("/members", ctl.GetMembers)
			protected.POST("/members", middleware.RequireRole("Boss", "Miniboss"), ctl.AddMember)
			protected.PUT("/members/:id/promote", middleware.RequireRole("Boss"), ctl.PromoteMember)
			protected.PUT("/members/:id/demote", middleware.RequireRole("Boss"), ctl.DemoteMember)
			protected.PUT("/members/:id/role", middleware.RequireRole("Boss"), ctl.UpdateMemberRole)
			protected.DELETE("/members/:id", middleware.RequireRole("Boss"), ctl.DeleteMember)

			// Finance
			protected.GET("/finance", ctl.GetTransactions)
			protected.POST("/finance", ctl.CreateTransaction)
			protected.PUT("/finance/:id/approve", middleware.RequireRole("Boss", "Miniboss"), ctl.ApproveTransaction)
			protected.PUT("/finance/:id/reject", middleware.RequireRole("Boss", "Miniboss"), ctl.RejectTransaction)
			protected.DELETE("/finance/:id", middleware.RequireRole("Boss", "Miniboss"), ctl.DeleteTransaction)

			// Inventory & Stash
			protected.GET("/inventory", ctl.GetInventory)
			protected.POST("/inventory", ctl.AddInventoryItem)
			protected.PUT("/inventory/:id", ctl.UpdateInventoryItem)
			protected.DELETE("/inventory/:id", ctl.DeleteInventoryItem)

			// Warehouses & Activities
			protected.GET("/warehouses", ctl.GetWarehouses)
			protected.GET("/activities", ctl.GetActivities)
			protected.GET("/logs", middleware.RequireRole("Boss", "Miniboss"), ctl.GetLogs)

			// Weekly Dues ($30,000 / week)
			protected.GET("/dues", ctl.GetWeeklyDues)
			protected.POST("/dues/pay", ctl.PayWeeklyDues)
			protected.POST("/dues/toggle", middleware.RequireRole("Boss", "Miniboss"), ctl.ToggleWeeklyDues)
			protected.POST("/dues/reset", middleware.RequireRole("Boss"), ctl.ResetWeeklyDues)

			// Global Search & Settings
			protected.GET("/search", ctl.GlobalSearch)
			protected.GET("/settings", ctl.GetSettings)
			protected.POST("/settings", middleware.RequireRole("Boss"), ctl.UpdateSettings)
		}
	}

	log.Printf("[GANG LEDGER] Server starting on port %s...", cfg.Port)
	r.Run(":" + cfg.Port)
}

func seedDatabase(db *gorm.DB) {
	// Clean purge test/sample data
	db.Exec("DELETE FROM money_transactions")
	db.Exec("DELETE FROM inventory_items")
	db.Exec("DELETE FROM inventory_logs")
	db.Exec("DELETE FROM activity_logs")
	db.Exec("DELETE FROM weekly_dues")
	db.Exec("DELETE FROM notifications")
	db.Exec("DELETE FROM login_logs")
	db.Exec("DELETE FROM members WHERE citizen_id != '000000'")
	db.Exec("DELETE FROM users WHERE username != 'boss'")

	var roleCount int64
	db.Model(&models.Role{}).Count(&roleCount)
	if roleCount == 0 {
		roles := []models.Role{
			{Name: models.RoleBoss, BadgeColor: "#C8A24C", Level: 100},
			{Name: models.RoleMiniboss, BadgeColor: "#E3C26E", Level: 80},
			{Name: models.RoleLeader, BadgeColor: "#9B59B6", Level: 60},
		}
		for i := range roles {
			db.Create(&roles[i])
		}
	}

	var bossUser models.User
	if err := db.Where("username = ?", "boss").First(&bossUser).Error; err != nil {
		var bossRole models.Role
		db.Where("name = ?", models.RoleBoss).First(&bossRole)

		var bossMember models.Member
		if err := db.Where("citizen_id = ?", "000000").First(&bossMember).Error; err != nil {
			bossMember = models.Member{
				CharacterName: "Boss Admin",
				Discord:       "Boss#0001",
				CitizenID:     "000000",
				RoleID:        bossRole.ID,
				JoinDate:      time.Now(),
				Status:        "Active",
				IsOnline:      true,
				Salary:        0,
				Contribution:  0,
				Avatar:        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop",
				Notes:         "Syndicate Boss Admin.",
			}
			db.Create(&bossMember)
		}

		hash, _ := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
		db.Create(&models.User{
			Username:     "boss",
			Email:        "boss@zeta.com",
			PasswordHash: string(hash),
			CitizenID:    "000000",
			MemberID:     &bossMember.ID,
			Status:       "Active",
		})
	}

	var vaultCount int64
	db.Model(&models.GangVault{}).Count(&vaultCount)
	if vaultCount == 0 {
		db.Create(&models.GangVault{
			ID:             1,
			CurrentBalance: 0.0,
		})
	} else {
		db.Model(&models.GangVault{}).Where("id = 1").Update("current_balance", 0.0)
	}

	// Initial Notification
	db.Create(&models.Notification{
		Title:   "SYSTEM ONLINE",
		Message: "GANG LEDGER Command Protocol initialized. All operations live.",
		Type:    "success",
		IsRead:  false,
	})
}
