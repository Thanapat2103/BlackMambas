package controllers

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"gang-ledger-backend/config"
	"gang-ledger-backend/models"
	"gang-ledger-backend/services"
	"gang-ledger-backend/websocket"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type Controller struct {
	DB  *gorm.DB
	CFG config.Config
	Hub *websocket.Hub
}

func NewController(db *gorm.DB, cfg config.Config, hub *websocket.Hub) *Controller {
	return &Controller{
		DB:  db,
		CFG: cfg,
		Hub: hub,
	}
}

// ----------------------------------------------------
// AUTH CONTROLLER
// ----------------------------------------------------

type LoginInput struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func (ctl *Controller) Login(c *gin.Context) {
	var input LoginInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Username and password required"})
		return
	}

	var user models.User
	if err := ctl.DB.Preload("Member.Role").Where("username = ?", input.Username).First(&user).Error; err != nil {
		// Log failed login
		ctl.DB.Create(&models.LoginLog{
			Username:  input.Username,
			IP:        c.ClientIP(),
			UserAgent: c.Request.UserAgent(),
			Status:    "Failed",
		})
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	if bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(input.Password)) != nil {
		ctl.DB.Create(&models.LoginLog{
			Username:  input.Username,
			IP:        c.ClientIP(),
			UserAgent: c.Request.UserAgent(),
			Status:    "Failed",
		})
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	// Generate JWT Token
	roleName := "Recruit"
	if user.Member != nil && user.Member.Role.Name != "" {
		roleName = string(user.Member.Role.Name)
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":      user.ID,
		"username": user.Username,
		"role":     roleName,
		"exp":      time.Now().Add(time.Hour * 24).Unix(),
	})

	tokenString, err := token.SignedString([]byte(ctl.CFG.JWTSecret))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	// Log success login & mark member online
	if user.MemberID != nil && *user.MemberID > 0 {
		ctl.DB.Model(&models.Member{}).Where("id = ?", *user.MemberID).Updates(map[string]interface{}{
			"is_online": true,
			"status":    "Active",
		})
	}

	ctl.DB.Create(&models.LoginLog{
		Username:  user.Username,
		IP:        c.ClientIP(),
		UserAgent: c.Request.UserAgent(),
		Status:    "Success",
	})

	ctl.DB.Create(&models.ActivityLog{
		ActionType:     "Login",
		ActorName:      user.Username,
		ActorAvatar:    user.Avatar,
		Title:          "User Authenticated",
		Description:    fmt.Sprintf("Member %s logged in into GANG LEDGER HUD", user.Username),
		Severity:       "Info",
		TargetUsername: user.Username,
	})

	c.JSON(http.StatusOK, gin.H{
		"token": tokenString,
		"user":  user,
		"role":  roleName,
	})
}

type RegisterInput struct {
	Username  string `json:"username" binding:"required"`
	Email     string `json:"email" binding:"required"`
	Password  string `json:"password" binding:"required"`
	CitizenID string `json:"citizen_id" binding:"required"`
	Discord   string `json:"discord"`
	SteamHex  string `json:"steam_hex"`
}

func (ctl *Controller) Register(c *gin.Context) {
	var input RegisterInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	hashed, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	// 1. Purge all soft-deleted users/members matching username, email or citizen_id
	ctl.DB.Unscoped().Where("citizen_id = ? OR character_name = ?", input.CitizenID, input.Username).Where("deleted_at IS NOT NULL").Delete(&models.Member{})
	ctl.DB.Unscoped().Where("citizen_id = ? OR username = ? OR email = ?", input.CitizenID, input.Username, input.Email).Where("deleted_at IS NOT NULL").Delete(&models.User{})

	// 2. Clean up any orphaned users (users whose linked member no longer exists)
	var orphanUsers []models.User
	ctl.DB.Find(&orphanUsers)
	for _, u := range orphanUsers {
		if u.MemberID != nil {
			var m models.Member
			if err := ctl.DB.First(&m, *u.MemberID).Error; err != nil {
				ctl.DB.Unscoped().Delete(&u)
			}
		}
	}

	// 3. Specific checks for active duplicate username, email, or citizen_id
	var checkUser models.User
	if err := ctl.DB.Where("username = ?", input.Username).First(&checkUser).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Username '%s' ถูกใช้งานในระบบแล้ว", input.Username)})
		return
	}
	if err := ctl.DB.Where("email = ?", input.Email).First(&checkUser).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("อีเมล '%s' ถูกใช้งานในระบบแล้ว", input.Email)})
		return
	}
	if err := ctl.DB.Where("citizen_id = ?", input.CitizenID).First(&checkUser).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("เบอร์โทรศัพท์ '%s' ถูกใช้งานในระบบแล้ว", input.CitizenID)})
		return
	}

	var checkMember models.Member
	if err := ctl.DB.Where("citizen_id = ?", input.CitizenID).First(&checkMember).Error; err == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("เบอร์โทรศัพท์ '%s' ถูกใช้งานในระบบแล้ว", input.CitizenID)})
		return
	}

	// 4. Assign default role (RoleLeader since Recruit was removed)
	var defaultRole models.Role
	if err := ctl.DB.Where("name = ?", models.RoleLeader).First(&defaultRole).Error; err != nil {
		ctl.DB.Order("level asc").First(&defaultRole)
	}

	member := models.Member{
		CharacterName: input.Username,
		Discord:       input.Discord,
		SteamHex:      input.SteamHex,
		CitizenID:     input.CitizenID,
		RoleID:        defaultRole.ID,
		JoinDate:      time.Now(),
		Status:        "Active",
		IsOnline:      true,
		Avatar:        "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop",
	}

	if err := ctl.DB.Create(&member).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("ไม่สามารถสร้างสมาชิกได้ (เบอร์โทรศัพท์ %s อาจถูกใช้งานแล้ว)", input.CitizenID)})
		return
	}

	user := models.User{
		Username:     input.Username,
		Email:        input.Email,
		PasswordHash: string(hashed),
		DiscordID:    input.Discord,
		SteamHex:     input.SteamHex,
		CitizenID:    input.CitizenID,
		Avatar:       member.Avatar,
		MemberID:     &member.ID,
		Status:       "Active",
	}

	if err := ctl.DB.Create(&user).Error; err != nil {
		ctl.DB.Unscoped().Delete(&member)
		c.JSON(http.StatusBadRequest, gin.H{"error": "ไม่สามารถสร้างบัญชีผู้ใช้ได้ (Username หรือ Email ซ้ำ)"})
		return
	}

	ctl.Hub.Broadcast("MEMBER_UPDATE", member)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusCreated, gin.H{"message": "ลงทะเบียนสำเร็จเรียบร้อย สามารถเข้าสู่ระบบได้ทันที"})
}

func (ctl *Controller) Profile(c *gin.Context) {
	username, _ := c.Get("username")
	var user models.User
	if err := ctl.DB.Preload("Member.Role").Where("username = ?", username).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	c.JSON(http.StatusOK, user)
}

type UpdateProfileInput struct {
	Name      string `json:"name"`
	Avatar    string `json:"avatar"`
	CitizenID string `json:"citizen_id"`
	Password  string `json:"password"`
}

func (ctl *Controller) UpdateProfile(c *gin.Context) {
	username, _ := c.Get("username")
	var input UpdateProfileInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var user models.User
	if err := ctl.DB.Preload("Member").Where("username = ?", username).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	if input.Avatar != "" {
		user.Avatar = input.Avatar
	}
	if input.CitizenID != "" {
		user.CitizenID = input.CitizenID
	}
	if input.Password != "" {
		hashed, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
		if err == nil {
			user.PasswordHash = string(hashed)
		}
	}
	ctl.DB.Save(&user)

	if user.MemberID != nil && *user.MemberID > 0 {
		var member models.Member
		if err := ctl.DB.First(&member, *user.MemberID).Error; err == nil {
			if input.Name != "" {
				member.CharacterName = input.Name
			}
			if input.Avatar != "" {
				member.Avatar = input.Avatar
			}
			if input.CitizenID != "" {
				member.CitizenID = input.CitizenID
			}
			ctl.DB.Save(&member)
		}
	}

	ctl.DB.Create(&models.ActivityLog{
		ActionType:     "Update Profile",
		ActorName:      user.Username,
		ActorAvatar:    user.Avatar,
		Title:          "อัปเดตโปรไฟล์ส่วนตัว",
		Description:    fmt.Sprintf("สมาชิก %s ทำการอัปเดตข้อมูลโปรไฟล์ส่วนตัวในระบบ", user.Username),
		Severity:       "Info",
		TargetUsername: user.Username,
	})

	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, gin.H{"message": "Profile updated successfully", "user": user})
}

// ----------------------------------------------------
// DASHBOARD CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GetDashboardStats(c *gin.Context) {
	var totalIncome, totalExpense float64
	var vault models.GangVault
	if err := ctl.DB.First(&vault, 1).Error; err != nil {
		vault = models.GangVault{ID: 1, CurrentBalance: totalIncome - totalExpense, UpdatedAt: time.Now()}
		ctl.DB.Create(&vault)
	}

	now := time.Now()
	startOfDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	startOfMonth := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())

	var todayIncome, todayExpense float64
	ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ?", "Deposit", "Approved", startOfDay).Select("COALESCE(SUM(amount), 0)").Scan(&todayIncome)
	ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ?", "Withdraw", "Approved", startOfDay).Select("COALESCE(SUM(amount), 0)").Scan(&todayExpense)

	var monthlyIncome, monthlyExpense float64
	ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ?", "Deposit", "Approved", startOfMonth).Select("COALESCE(SUM(amount), 0)").Scan(&monthlyIncome)
	ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ?", "Withdraw", "Approved", startOfMonth).Select("COALESCE(SUM(amount), 0)").Scan(&monthlyExpense)

	currentBalance := vault.CurrentBalance
	profit := monthlyIncome - monthlyExpense

	var onlineMembers, totalMembers int64
	ctl.DB.Model(&models.Member{}).Where("is_online = ? OR status = ?", true, "Active").Count(&onlineMembers)
	ctl.DB.Model(&models.Member{}).Count(&totalMembers)
	if onlineMembers == 0 && totalMembers > 0 {
		onlineMembers = 1
	}
	if onlineMembers > totalMembers {
		onlineMembers = totalMembers
	}

	var weaponsCount, itemsCount int64
	ctl.DB.Model(&models.InventoryItem{}).Where("category IN ('Weapons', 'อาวุธปืน')").Select("COALESCE(SUM(quantity), 0)").Scan(&weaponsCount)
	ctl.DB.Model(&models.InventoryItem{}).Select("COALESCE(SUM(quantity), 0)").Scan(&itemsCount)

	var recentTransactions []models.MoneyTransaction
	ctl.DB.Order("created_at desc").Limit(5).Find(&recentTransactions)

	var recentLogs []models.ActivityLog
	ctl.DB.Order("created_at desc").Limit(8).Find(&recentLogs)

	// 7-day weekly stats calculation
	weeklyIncome := make([]float64, 7)
	weeklyExpense := make([]float64, 7)
	weeklyLabels := make([]string, 7)

	for i := 6; i >= 0; i-- {
		dayStart := time.Date(now.Year(), now.Month(), now.Day()-i, 0, 0, 0, 0, now.Location())
		dayEnd := dayStart.Add(24 * time.Hour)
		var inc, exp float64
		ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ? AND created_at < ?", "Deposit", "Approved", dayStart, dayEnd).Select("COALESCE(SUM(amount), 0)").Scan(&inc)
		ctl.DB.Model(&models.MoneyTransaction{}).Where("type = ? AND status = ? AND created_at >= ? AND created_at < ?", "Withdraw", "Approved", dayStart, dayEnd).Select("COALESCE(SUM(amount), 0)").Scan(&exp)
		
		weeklyIncome[6-i] = inc
		weeklyExpense[6-i] = exp
		weeklyLabels[6-i] = dayStart.Format("02/01")
	}

	// Inventory Category breakdown
	type CatStat struct {
		Category string `json:"category"`
		Total    int64  `json:"total"`
	}
	var catStats []CatStat
	ctl.DB.Model(&models.InventoryItem{}).Select("category, COALESCE(SUM(quantity), 0) as total").Group("category").Scan(&catStats)

	c.JSON(http.StatusOK, gin.H{
		"current_balance": currentBalance,
		"today_income":    todayIncome,
		"today_expense":   todayExpense,
		"monthly_income":  monthlyIncome,
		"monthly_expense": monthlyExpense,
		"profit":          profit,
		"online_members":  onlineMembers,
		"offline_members": totalMembers - onlineMembers,
		"total_members":   totalMembers,
		"weapons":         weaponsCount,
		"items":           itemsCount,
		"recent_trans":    recentTransactions,
		"recent_logs":     recentLogs,
		"weekly_income":   weeklyIncome,
		"weekly_expense":  weeklyExpense,
		"weekly_labels":   weeklyLabels,
		"cat_stats":       catStats,
	})
}

// ----------------------------------------------------
// MEMBERS CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GetMembers(c *gin.Context) {
	var members []models.Member
	ctl.DB.Preload("Role").Find(&members)
	c.JSON(http.StatusOK, members)
}

func (ctl *Controller) AddMember(c *gin.Context) {
	var member models.Member
	if err := c.ShouldBindJSON(&member); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if there is an existing or soft-deleted member with this citizen_id
	var existingMember models.Member
	if err := ctl.DB.Unscoped().Where("citizen_id = ?", member.CitizenID).First(&existingMember).Error; err == nil {
		if existingMember.DeletedAt.Valid {
			// Hard delete old soft-deleted member & user to free unique constraint index
			ctl.DB.Unscoped().Delete(&existingMember)
			ctl.DB.Unscoped().Where("citizen_id = ?", member.CitizenID).Delete(&models.User{})
		} else {
			c.JSON(http.StatusBadRequest, gin.H{"error": "มีสมาชิกที่มีเบอร์โทรนี้อยู่แล้วในระบบ"})
			return
		}
	}

	member.JoinDate = time.Now()
	member.Status = "Active"
	if err := ctl.DB.Create(&member).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ctl.Hub.Broadcast("MEMBER_UPDATE", member)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusCreated, member)
}

func (ctl *Controller) PromoteMember(c *gin.Context) {
	id := c.Param("id")
	var member models.Member
	if err := ctl.DB.Preload("Role").First(&member, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Member not found"})
		return
	}

	var roles []models.Role
	ctl.DB.Order("level desc").Find(&roles)

	// Promote to next higher role if available
	for i, r := range roles {
		if r.ID == member.RoleID && i > 0 {
			member.RoleID = roles[i-1].ID
			ctl.DB.Save(&member)

			ctl.DB.Create(&models.ActivityLog{
				ActionType:     "Promotion",
				ActorName:      "Admin",
				Title:          "Member Promoted",
				Description:    fmt.Sprintf("Promoted %s to %s", member.CharacterName, roles[i-1].Name),
				Severity:       "Success",
				TargetRole:     "Boss,Miniboss",
				TargetUsername: member.CharacterName,
			})
			break
		}
	}
	ctl.Hub.Broadcast("MEMBER_UPDATE", member)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, member)
}

func (ctl *Controller) DemoteMember(c *gin.Context) {
	id := c.Param("id")
	var member models.Member
	if err := ctl.DB.Preload("Role").First(&member, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Member not found"})
		return
	}

	var roles []models.Role
	ctl.DB.Order("level desc").Find(&roles)

	for i, r := range roles {
		if r.ID == member.RoleID && i < len(roles)-1 {
			member.RoleID = roles[i+1].ID
			ctl.DB.Save(&member)

			ctl.DB.Create(&models.ActivityLog{
				ActionType:     "Demote",
				ActorName:      "Admin",
				Title:          "Member Demoted",
				Description:    fmt.Sprintf("Demoted %s to %s", member.CharacterName, roles[i+1].Name),
				Severity:       "Warning",
				TargetRole:     "Boss,Miniboss",
				TargetUsername: member.CharacterName,
			})
			break
		}
	}
	ctl.Hub.Broadcast("MEMBER_UPDATE", member)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, member)
}

func (ctl *Controller) DeleteMember(c *gin.Context) {
	id := c.Param("id")
	var member models.Member
	if err := ctl.DB.Unscoped().First(&member, id).Error; err == nil {
		// Nullify foreign key in money_transactions to avoid FK violation
		ctl.DB.Model(&models.MoneyTransaction{}).Where("member_id = ?", member.ID).Update("member_id", nil)
		// Delete linked user account
		ctl.DB.Unscoped().Where("citizen_id = ? OR member_id = ?", member.CitizenID, member.ID).Delete(&models.User{})
		// Hard delete member record
		ctl.DB.Unscoped().Delete(&member)
	}
	ctl.Hub.Broadcast("MEMBER_UPDATE", gin.H{"deleted_id": id, "type": "refresh"})
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, gin.H{"message": "Member removed"})
}

func (ctl *Controller) GetRoles(c *gin.Context) {
	var roles []models.Role
	ctl.DB.Where("name NOT IN ?", []string{"Recruit", "Member"}).Order("level desc").Find(&roles)
	c.JSON(http.StatusOK, roles)
}

type UpdateRoleInput struct {
	RoleID uint `json:"role_id" binding:"required"`
}

func (ctl *Controller) UpdateMemberRole(c *gin.Context) {
	id := c.Param("id")
	var input UpdateRoleInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var member models.Member
	if err := ctl.DB.First(&member, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Member not found"})
		return
	}

	var targetRole models.Role
	if err := ctl.DB.First(&targetRole, input.RoleID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Role ID"})
		return
	}

	member.RoleID = targetRole.ID
	ctl.DB.Save(&member)

	ctl.DB.Create(&models.ActivityLog{
		ActionType:  "Role Update",
		ActorName:   "Boss",
		Title:       "Member Role Changed in Database",
		Description: fmt.Sprintf("Assigned role %s to member %s", targetRole.Name, member.CharacterName),
		Severity:    "Info",
	})

	ctl.DB.Preload("Role").First(&member, id)
	ctl.Hub.Broadcast("MEMBER_UPDATE", member)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, member)
}

// ----------------------------------------------------
// FINANCE CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GetTransactions(c *gin.Context) {
	var txs []models.MoneyTransaction
	ctl.DB.Preload("Member").Order("created_at desc").Find(&txs)
	c.JSON(http.StatusOK, txs)
}

type TransactionInput struct {
	Type        string  `json:"type" binding:"required"`
	Amount      float64 `json:"amount" binding:"required"`
	Category    string  `json:"category"`
	MemberID    uint    `json:"member_id"`
	Receiver    string  `json:"receiver"`
	ProofImage  string  `json:"proof_image"`
	Note        string  `json:"note"`
}

func (ctl *Controller) CreateTransaction(c *gin.Context) {
	var input TransactionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Resolve logged in member from JWT
	userIDVal, exists := c.Get("userID")
	var loggedInUser models.User
	if exists {
		ctl.DB.Preload("Member").First(&loggedInUser, userIDVal)
	}

	senderName := "สมาชิกแก๊ง"
	var member models.Member
	if loggedInUser.MemberID != nil && *loggedInUser.MemberID > 0 {
		member = *loggedInUser.Member
		senderName = member.CharacterName
	} else if input.MemberID > 0 {
		ctl.DB.First(&member, input.MemberID)
		if member.CharacterName != "" {
			senderName = member.CharacterName
		}
	} else if loggedInUser.Username != "" {
		senderName = loggedInUser.Username
		ctl.DB.Where("character_name = ?", loggedInUser.Username).First(&member)
	}

	tx := models.MoneyTransaction{
		Type:         input.Type,
		Amount:       input.Amount,
		Category:     input.Category,
		SenderName:   senderName,
		ReceiverName: input.Receiver,
		MemberID:     member.ID,
		Status:       "Pending",
		ApproverName: "รอการอนุมัติ",
		ProofImage:   input.ProofImage,
		Note:         input.Note,
		BalanceAfter: 0,
	}

	ctl.DB.Create(&tx)

	// Create Activity Log
	ctl.DB.Create(&models.ActivityLog{
		ActionType:     input.Type,
		ActorName:      senderName,
		ActorAvatar:    member.Avatar,
		Title:          fmt.Sprintf("คำร้อง %s ยอด $%s (รอการอนุมัติ)", input.Type, strconv.FormatFloat(input.Amount, 'f', 2, 64)),
		Description:    fmt.Sprintf("%s ยื่นคำร้องขอ %s หมวดหมู่: %s ยอด $%s", senderName, input.Type, input.Category, strconv.FormatFloat(input.Amount, 'f', 2, 64)),
		Severity:       "Warning",
		TargetRole:     "Boss,Miniboss",
		TargetUsername: senderName,
	})

	// Dispatch WebSocket & Discord webhook
	ctl.Hub.Broadcast("MONEY_UPDATE", tx)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	services.SendDiscordWebhook(ctl.CFG.DiscordWebhookURL, fmt.Sprintf("FINANCE REQUEST: %s", input.Type), fmt.Sprintf("Amount: $%f requested by %s", input.Amount, senderName), false)

	c.JSON(http.StatusCreated, tx)
}

func (ctl *Controller) ApproveTransaction(c *gin.Context) {
	id := c.Param("id")
	var tx models.MoneyTransaction
	if err := ctl.DB.Preload("Member").First(&tx, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transaction not found"})
		return
	}

	if tx.Status != "Pending" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รายการนี้ได้รับการอนุมัติหรือปฏิเสธไปแล้ว"})
		return
	}

	var vault models.GangVault
	if err := ctl.DB.First(&vault, 1).Error; err != nil {
		vault = models.GangVault{ID: 1, CurrentBalance: 0, UpdatedAt: time.Now()}
		ctl.DB.Create(&vault)
	}

	newBalance := vault.CurrentBalance
	if tx.Type == "Deposit" {
		newBalance += tx.Amount
		vault.CurrentBalance = newBalance
		vault.UpdatedAt = time.Now()
		ctl.DB.Save(&vault)
		if tx.MemberID > 0 {
			var member models.Member
			ctl.DB.First(&member, tx.MemberID)
			member.TotalDeposit += tx.Amount
			member.TotalTransaction++
			ctl.DB.Save(&member)

			// Auto sync to WeeklyDues if deposit is >= 30,000 or mentions weekly dues
			if tx.Amount >= 30000 || strings.Contains(tx.Category, "สัปดาห์") || strings.Contains(tx.Category, "ต๋ง") {
				year, week := getCurrentYearAndWeek()
				var dues models.WeeklyDues
				err := ctl.DB.Where("member_id = ? AND year = ? AND week_number = ?", member.ID, year, week).First(&dues).Error
				now := time.Now()
				if err != nil {
					dues = models.WeeklyDues{
						MemberID:   member.ID,
						Year:       year,
						WeekNumber: week,
						Amount:     tx.Amount,
						Status:     "Paid",
						ProofImage: tx.ProofImage,
						PaidAt:     &now,
						Note:       tx.Note,
					}
					ctl.DB.Create(&dues)
				} else {
					dues.Status = "Paid"
					dues.Amount = tx.Amount
					if tx.ProofImage != "" {
						dues.ProofImage = tx.ProofImage
					}
					dues.PaidAt = &now
					ctl.DB.Save(&dues)
				}
				ctl.Hub.Broadcast("DUES_UPDATE", dues)
			}
		}
	} else if tx.Type == "Withdraw" {
		if vault.CurrentBalance < tx.Amount {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("เงินในตู้เซฟกลางไม่พอให้ถอน (ปัจจุบันมี $%s)", strconv.FormatFloat(vault.CurrentBalance, 'f', 2, 64))})
			return
		}
		newBalance -= tx.Amount
		vault.CurrentBalance = newBalance
		vault.UpdatedAt = time.Now()
		ctl.DB.Save(&vault)
		if tx.MemberID > 0 {
			var member models.Member
			ctl.DB.First(&member, tx.MemberID)
			member.TotalWithdraw += tx.Amount
			member.TotalTransaction++
			ctl.DB.Save(&member)
		}
	}

	tx.Status = "Approved"
	tx.ApproverName = "Boss/Miniboss"
	tx.BalanceAfter = newBalance
	ctl.DB.Save(&tx)

	ctl.DB.Create(&models.ActivityLog{
		ActionType:     "Approved",
		ActorName:      "Boss/Miniboss",
		Title:          fmt.Sprintf("อนุมัติ %s ยอด $%s สำเร็จ", tx.Type, strconv.FormatFloat(tx.Amount, 'f', 2, 64)),
		Description:    fmt.Sprintf("อนุมัติรายการ #%d (%s) ยอด $%s ของ %s เรียบร้อย ยอดเซฟใหม่: $%s", tx.ID, tx.Type, strconv.FormatFloat(tx.Amount, 'f', 2, 64), tx.SenderName, strconv.FormatFloat(newBalance, 'f', 2, 64)),
		Severity:       "Success",
		TargetRole:     "Boss,Miniboss",
		TargetUsername: tx.SenderName,
	})

	ctl.Hub.Broadcast("MONEY_UPDATE", tx)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, tx)
}

func (ctl *Controller) RejectTransaction(c *gin.Context) {
	id := c.Param("id")
	var tx models.MoneyTransaction
	if err := ctl.DB.First(&tx, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transaction not found"})
		return
	}

	if tx.Status != "Pending" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "รายการนี้ได้รับการอนุมัติหรือปฏิเสธไปแล้ว"})
		return
	}

	tx.Status = "Rejected"
	tx.ApproverName = "Boss/Miniboss"
	ctl.DB.Save(&tx)

	ctl.DB.Create(&models.ActivityLog{
		ActionType:     "Rejected",
		ActorName:      "Boss/Miniboss",
		Title:          fmt.Sprintf("ปฏิเสธ %s ยอด $%s", tx.Type, strconv.FormatFloat(tx.Amount, 'f', 2, 64)),
		Description:    fmt.Sprintf("ปฏิเสธคำร้อง #%d (%s) ยอด $%s ของ %s", tx.ID, tx.Type, strconv.FormatFloat(tx.Amount, 'f', 2, 64), tx.SenderName),
		Severity:       "Danger",
		TargetRole:     "Boss,Miniboss",
		TargetUsername: tx.SenderName,
	})

	ctl.Hub.Broadcast("MONEY_UPDATE", tx)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, tx)
}

func (ctl *Controller) DeleteTransaction(c *gin.Context) {
	id := c.Param("id")
	var tx models.MoneyTransaction
	if err := ctl.DB.First(&tx, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transaction not found"})
		return
	}

	ctl.DB.Delete(&tx)

	ctl.DB.Create(&models.ActivityLog{
		ActionType:  "Delete",
		ActorName:   "Boss",
		Title:       fmt.Sprintf("ลบประวัติการเงิน #%d", tx.ID),
		Description: fmt.Sprintf("ลบรายการธุรกรรม #%d (%s ยอด $%s) ออกจากระบบ", tx.ID, tx.Type, strconv.FormatFloat(tx.Amount, 'f', 2, 64)),
		Severity:    "Warning",
	})

	ctl.Hub.Broadcast("MONEY_UPDATE", gin.H{"deleted_id": id})
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, gin.H{"message": "Transaction deleted successfully"})
}

// ----------------------------------------------------
// INVENTORY CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GetInventory(c *gin.Context) {
	var items []models.InventoryItem
	ctl.DB.Find(&items)
	c.JSON(http.StatusOK, items)
}

func (ctl *Controller) AddInventoryItem(c *gin.Context) {
	var item models.InventoryItem
	if err := c.ShouldBindJSON(&item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	item.LastUpdated = time.Now()
	ctl.DB.Create(&item)

	ctl.DB.Create(&models.InventoryLog{
		ItemName:  item.Name,
		Action:    "Added",
		Quantity:  item.Quantity,
		Category:  item.Category,
		ActorName: "Commander",
		Warehouse: "Main Vault",
		Details:   fmt.Sprintf("Added %d x %s into vault", item.Quantity, item.Name),
	})

	ctl.Hub.Broadcast("INVENTORY_UPDATE", item)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusCreated, item)
}

func (ctl *Controller) DeleteInventoryItem(c *gin.Context) {
	id := c.Param("id")
	var item models.InventoryItem
	if err := ctl.DB.First(&item, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	ctl.DB.Delete(&item)

	ctl.DB.Create(&models.InventoryLog{
		ItemName:  item.Name,
		Action:    "Removed",
		Quantity:  item.Quantity,
		Category:  item.Category,
		ActorName: "Commander",
		Warehouse: "Main Vault",
		Details:   fmt.Sprintf("Removed %d x %s from inventory vault", item.Quantity, item.Name),
	})

	ctl.Hub.Broadcast("INVENTORY_UPDATE", gin.H{"deleted_id": id})
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, gin.H{"message": "Item deleted successfully"})
}

type UpdateInventoryInput struct {
	Name     string  `json:"name"`
	Category string  `json:"category"`
	Quantity int     `json:"quantity"`
	Weight   float64 `json:"weight"`
	Price    float64 `json:"price"`
	Owner    string  `json:"owner"`
	Image    string  `json:"image"`
}

func (ctl *Controller) UpdateInventoryItem(c *gin.Context) {
	id := c.Param("id")
	var item models.InventoryItem
	if err := ctl.DB.First(&item, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	var input UpdateInventoryInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	oldOwner := item.Owner
	oldQty := item.Quantity

	if input.Name != "" {
		item.Name = input.Name
	}
	if input.Category != "" {
		item.Category = input.Category
	}
	if input.Quantity >= 0 {
		item.Quantity = input.Quantity
	}
	if input.Weight > 0 {
		item.Weight = input.Weight
	}
	if input.Price >= 0 {
		item.Price = input.Price
	}
	if input.Owner != "" {
		item.Owner = input.Owner
	}
	if input.Image != "" {
		item.Image = input.Image
	}
	item.LastUpdated = time.Now()

	ctl.DB.Save(&item)

	actionText := "Updated"
	detailsText := fmt.Sprintf("Updated details of %s", item.Name)
	if oldOwner != item.Owner {
		actionText = "Transferred"
		detailsText = fmt.Sprintf("Transferred %s from %s to %s", item.Name, oldOwner, item.Owner)
	} else if oldQty != item.Quantity {
		actionText = "Quantity Adjusted"
		detailsText = fmt.Sprintf("Adjusted quantity of %s from %d to %d", item.Name, oldQty, item.Quantity)
	}

	ctl.DB.Create(&models.InventoryLog{
		ItemName:  item.Name,
		Action:    actionText,
		Quantity:  item.Quantity,
		Category:  item.Category,
		ActorName: "Commander",
		Warehouse: item.Owner,
		Details:   detailsText,
	})

	ctl.DB.Create(&models.ActivityLog{
		ActionType:  "Item Update",
		ActorName:   "Commander",
		Title:       fmt.Sprintf("อัปเดตสิ่งของ %s", item.Name),
		Description: detailsText,
		Severity:    "Info",
		TargetRole:  "All",
	})

	ctl.Hub.Broadcast("INVENTORY_UPDATE", item)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, item)
}

// ----------------------------------------------------
// VEHICLES CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GetVehicles(c *gin.Context) {
	var vehicles []models.Vehicle
	ctl.DB.Find(&vehicles)
	c.JSON(http.StatusOK, vehicles)
}

func (ctl *Controller) ServiceVehicle(c *gin.Context) {
	id := c.Param("id")
	var vehicle models.Vehicle
	if err := ctl.DB.First(&vehicle, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vehicle not found"})
		return
	}
	vehicle.Engine = 100.0
	vehicle.Body = 100.0
	vehicle.Fuel = 100.0
	vehicle.Status = "Stored"
	vehicle.LastService = time.Now()
	ctl.DB.Save(&vehicle)

	ctl.DB.Create(&models.VehicleLog{
		VehicleName: vehicle.Name,
		Plate:       vehicle.Plate,
		Action:      "Repaired",
		ActorName:   "Mechanic Lead",
		Location:    vehicle.Garage,
		Note:        "Fully serviced engine, body, and refueled tank.",
	})

	ctl.Hub.Broadcast("VEHICLE_UPDATE", vehicle)
	c.JSON(http.StatusOK, vehicle)
}

// ----------------------------------------------------
// WAREHOUSE, BUSINESS, PROPERTY & LOGS CONTROLLERS
// ----------------------------------------------------

func (ctl *Controller) GetWarehouses(c *gin.Context) {
	var warehouses []models.Warehouse
	ctl.DB.Preload("Items").Find(&warehouses)
	c.JSON(http.StatusOK, warehouses)
}

func (ctl *Controller) GetBusinesses(c *gin.Context) {
	var businesses []models.Business
	ctl.DB.Find(&businesses)
	c.JSON(http.StatusOK, businesses)
}

func (ctl *Controller) GetProperties(c *gin.Context) {
	var properties []models.Property
	ctl.DB.Find(&properties)
	c.JSON(http.StatusOK, properties)
}

func (ctl *Controller) GetActivities(c *gin.Context) {
	var activities []models.ActivityLog
	ctl.DB.Order("created_at desc").Limit(50).Find(&activities)
	c.JSON(http.StatusOK, activities)
}

func (ctl *Controller) GetLogs(c *gin.Context) {
	var activityLogs []models.ActivityLog
	var invLogs []models.InventoryLog
	var vehLogs []models.VehicleLog

	ctl.DB.Order("created_at desc").Limit(50).Find(&activityLogs)
	ctl.DB.Order("created_at desc").Limit(50).Find(&invLogs)
	ctl.DB.Order("created_at desc").Limit(50).Find(&vehLogs)

	c.JSON(http.StatusOK, gin.H{
		"activity":  activityLogs,
		"inventory": invLogs,
		"vehicle":   vehLogs,
	})
}

// ----------------------------------------------------
// GLOBAL SEARCH & SETTINGS CONTROLLER
// ----------------------------------------------------

func (ctl *Controller) GlobalSearch(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusOK, gin.H{})
		return
	}

	likeQuery := "%" + query + "%"
	var members []models.Member
	var items []models.InventoryItem
	var vehicles []models.Vehicle
	var txs []models.MoneyTransaction

	ctl.DB.Where("character_name LIKE ? OR citizen_id LIKE ?", likeQuery, likeQuery).Limit(5).Find(&members)
	ctl.DB.Where("name LIKE ? OR category LIKE ?", likeQuery, likeQuery).Limit(5).Find(&items)
	ctl.DB.Where("name LIKE ? OR plate LIKE ?", likeQuery, likeQuery).Limit(5).Find(&vehicles)
	ctl.DB.Where("category LIKE ? OR note LIKE ? OR sender_name LIKE ?", likeQuery, likeQuery, likeQuery).Limit(5).Find(&txs)

	c.JSON(http.StatusOK, gin.H{
		"members":   members,
		"inventory": items,
		"vehicles":  vehicles,
		"finance":   txs,
	})
}

func (ctl *Controller) GetSettings(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"gang_name":       ctl.CFG.GangName,
		"gang_logo":       ctl.CFG.GangLogo,
		"discord_webhook": ctl.CFG.DiscordWebhookURL,
		"tax_rate":        ctl.CFG.TaxRate,
		"theme":           "Luxury Dark Gold",
		"language":        "EN/TH",
	})
}

func (ctl *Controller) UpdateSettings(c *gin.Context) {
	var input map[string]interface{}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if name, ok := input["gang_name"].(string); ok {
		ctl.CFG.GangName = name
	}
	if logo, ok := input["gang_logo"].(string); ok {
		ctl.CFG.GangLogo = logo
	}
	c.JSON(http.StatusOK, gin.H{"message": "Settings updated successfully"})
}

// ----------------------------------------------------
// WEEKLY DUES CONTROLLER ($30,000 / week)
// ----------------------------------------------------

func getCurrentYearAndWeek() (int, int) {
	year, week := time.Now().ISOWeek()
	return year, week
}

func (ctl *Controller) GetWeeklyDues(c *gin.Context) {
	year, week := getCurrentYearAndWeek()

	var members []models.Member
	ctl.DB.Preload("Role").Where("deleted_at IS NULL").Find(&members)

	var existingDues []models.WeeklyDues
	ctl.DB.Where("year = ? AND week_number = ?", year, week).Find(&existingDues)

	duesMap := make(map[uint]models.WeeklyDues)
	for _, d := range existingDues {
		duesMap[d.MemberID] = d
	}

	type MemberDuesStatus struct {
		MemberID      uint        `json:"member_id"`
		CharacterName string      `json:"character_name"`
		Role          models.Role `json:"role"`
		Avatar        string      `json:"avatar"`
		CitizenID     string      `json:"citizen_id"`
		Status        string      `json:"status"` // Paid, Unpaid
		Amount        float64     `json:"amount"`
		ProofImage    string      `json:"proof_image"`
		PaidAt        *time.Time  `json:"paid_at"`
		DuesID        uint        `json:"dues_id"`
	}

	var list []MemberDuesStatus
	paidCount := 0
	unpaidCount := 0
	totalCollected := 0.0

	for _, m := range members {
		d, exists := duesMap[m.ID]
		status := "Unpaid"
		amount := 30000.0
		var proofImage string
		var paidAt *time.Time
		var duesID uint

		if exists {
			status = d.Status
			amount = d.Amount
			proofImage = d.ProofImage
			paidAt = d.PaidAt
			duesID = d.ID
		} else {
			// Fallback: Check if an approved deposit >= 30,000 exists for this member
			var approvedTx models.MoneyTransaction
			errTx := ctl.DB.Where("status = ? AND type = ? AND (member_id = ? OR sender_name = ?) AND amount >= 30000", "Approved", "Deposit", m.ID, m.CharacterName).Order("created_at desc").First(&approvedTx).Error
			if errTx == nil {
				status = "Paid"
				amount = approvedTx.Amount
				proofImage = approvedTx.ProofImage
				paidAt = &approvedTx.CreatedAt
			}
		}

		if status == "Paid" {
			paidCount++
			totalCollected += amount
		} else {
			unpaidCount++
		}

		list = append(list, MemberDuesStatus{
			MemberID:      m.ID,
			CharacterName: m.CharacterName,
			Role:          m.Role,
			Avatar:        m.Avatar,
			CitizenID:     m.CitizenID,
			Status:        status,
			Amount:        amount,
			ProofImage:    proofImage,
			PaidAt:        paidAt,
			DuesID:        duesID,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"year":            year,
		"week_number":     week,
		"required_amount": 30000,
		"total_members":   len(members),
		"paid_count":      paidCount,
		"unpaid_count":    unpaidCount,
		"total_collected": totalCollected,
		"dues_list":       list,
	})
}

type PayDuesInput struct {
	MemberID   uint    `json:"member_id" binding:"required"`
	Amount     float64 `json:"amount"`
	ProofImage string  `json:"proof_image"`
	Note       string  `json:"note"`
}

func (ctl *Controller) PayWeeklyDues(c *gin.Context) {
	var input PayDuesInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	year, week := getCurrentYearAndWeek()
	amount := input.Amount
	if amount <= 0 {
		amount = 30000
	}

	var dues models.WeeklyDues
	err := ctl.DB.Where("member_id = ? AND year = ? AND week_number = ?", input.MemberID, year, week).First(&dues).Error

	now := time.Now()
	if err != nil {
		// Create new dues record
		dues = models.WeeklyDues{
			MemberID:   input.MemberID,
			Year:       year,
			WeekNumber: week,
			Amount:     amount,
			Status:     "Paid",
			ProofImage: input.ProofImage,
			PaidAt:     &now,
			Note:       input.Note,
		}
		ctl.DB.Create(&dues)
	} else {
		// Update existing
		dues.Status = "Paid"
		dues.Amount = amount
		dues.ProofImage = input.ProofImage
		dues.PaidAt = &now
		dues.Note = input.Note
		ctl.DB.Save(&dues)
	}

	// Also record transaction into Vault as Deposit
	var member models.Member
	ctl.DB.First(&member, input.MemberID)

	tx := models.MoneyTransaction{
		Type:         "Deposit",
		Amount:       amount,
		Category:     "ส่งเงินประจำสัปดาห์ ($30,000)",
		SenderName:   member.CharacterName,
		MemberID:     member.ID,
		Status:       "Approved",
		ApproverName: "ระบบอัตโนมัติ",
		ProofImage:   input.ProofImage,
		Note:         fmt.Sprintf("ค่าต๋งประจำสัปดาห์ที่ %d/ปี %d", week, year),
		BalanceAfter: 0,
	}
	ctl.DB.Create(&tx)

	// Update Vault
	var vault models.GangVault
	if err := ctl.DB.First(&vault, 1).Error; err == nil {
		vault.CurrentBalance += amount
		ctl.DB.Save(&vault)
		tx.BalanceAfter = vault.CurrentBalance
		ctl.DB.Save(&tx)
	}

	ctl.Hub.Broadcast("DUES_UPDATE", dues)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, dues)
}

func (ctl *Controller) ToggleWeeklyDues(c *gin.Context) {
	var input struct {
		MemberID uint   `json:"member_id" binding:"required"`
		Status   string `json:"status" binding:"required"` // Paid or Unpaid
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	year, week := getCurrentYearAndWeek()
	var dues models.WeeklyDues
	err := ctl.DB.Where("member_id = ? AND year = ? AND week_number = ?", input.MemberID, year, week).First(&dues).Error

	now := time.Now()
	if err != nil {
		dues = models.WeeklyDues{
			MemberID:   input.MemberID,
			Year:       year,
			WeekNumber: week,
			Amount:     30000,
			Status:     input.Status,
		}
		if input.Status == "Paid" {
			dues.PaidAt = &now
		}
		ctl.DB.Create(&dues)
	} else {
		dues.Status = input.Status
		if input.Status == "Paid" {
			dues.PaidAt = &now
		} else {
			dues.PaidAt = nil
		}
		ctl.DB.Save(&dues)
	}

	ctl.Hub.Broadcast("DUES_UPDATE", dues)
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, dues)
}

func (ctl *Controller) ResetWeeklyDues(c *gin.Context) {
	year, week := getCurrentYearAndWeek()
	ctl.DB.Unscoped().Where("year = ? AND week_number = ?", year, week).Delete(&models.WeeklyDues{})

	ctl.Hub.Broadcast("DUES_UPDATE", gin.H{"event": "reset"})
	ctl.Hub.Broadcast("DASHBOARD_UPDATE", gin.H{"type": "refresh"})
	c.JSON(http.StatusOK, gin.H{"message": "เริ่มสัปดาห์ใหม่เรียบร้อยแล้ว ทุกคนต้องส่งเงินสัปดาห์นี้"})
}
