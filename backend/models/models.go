package models

import (
	"time"

	"gorm.io/gorm"
)

type RoleName string

const (
	RoleBoss     RoleName = "Boss"
	RoleMiniboss RoleName = "Miniboss"
	RoleLeader   RoleName = "Leader"
	RoleMember   RoleName = "Member"
	RoleRecruit  RoleName = "Recruit"
)

type Permission struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"uniqueIndex;not null" json:"name"`
	Description string         `json:"description"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type Role struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        RoleName       `gorm:"uniqueIndex;not null" json:"name"`
	BadgeColor  string         `json:"badge_color"`
	Level       int            `json:"level"`
	Permissions []Permission   `gorm:"many2many:role_permissions;" json:"permissions"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type User struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	Username     string         `gorm:"uniqueIndex;not null" json:"username"`
	PasswordHash string         `json:"-"`
	Email        string         `gorm:"uniqueIndex" json:"email"`
	DiscordID    string         `json:"discord_id"`
	SteamHex     string         `json:"steam_hex"`
	CitizenID    string         `gorm:"uniqueIndex" json:"citizen_id"`
	Avatar       string         `json:"avatar"`
	Status       string         `gorm:"default:'Active'" json:"status"`
	MemberID     *uint          `json:"member_id"`
	Member       *Member        `gorm:"foreignKey:MemberID" json:"member,omitempty"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

type Member struct {
	ID               uint           `gorm:"primaryKey" json:"id"`
	CharacterName    string         `gorm:"not null" json:"character_name"`
	Discord          string         `json:"discord"`
	SteamHex         string         `json:"steam_hex"`
	License          string         `json:"license"`
	CitizenID        string         `gorm:"uniqueIndex;not null" json:"citizen_id"`
	RoleID           uint           `json:"role_id"`
	Role             Role           `gorm:"foreignKey:RoleID" json:"role"`
	JoinDate         time.Time      `json:"join_date"`
	Status           string         `gorm:"default:'Active'" json:"status"` // Active, Suspended, Offline
	IsOnline         bool           `gorm:"default:false" json:"is_online"`
	Salary           float64        `json:"salary"`
	Contribution     float64        `json:"contribution"`
	TotalDeposit     float64        `json:"total_deposit"`
	TotalWithdraw    float64        `json:"total_withdraw"`
	TotalTransaction int            `json:"total_transaction"`
	Avatar           string         `json:"avatar"`
	Notes            string         `json:"notes"`
	CreatedAt        time.Time      `json:"created_at"`
	UpdatedAt        time.Time      `json:"updated_at"`
	DeletedAt        gorm.DeletedAt `gorm:"index" json:"-"`
}

type MoneyTransaction struct {
	ID            uint           `gorm:"primaryKey" json:"id"`
	Type          string         `gorm:"not null" json:"type"` // Deposit, Withdraw, Transfer
	Amount        float64        `gorm:"not null" json:"amount"`
	Category      string         `json:"category"`
	SenderName    string         `json:"sender_name"`
	ReceiverName  string         `json:"receiver_name"`
	MemberID      uint           `json:"member_id"`
	Member        Member         `gorm:"foreignKey:MemberID" json:"member"`
	Status        string         `gorm:"default:'Approved'" json:"status"` // Pending, Approved, Rejected
	ApproverName  string         `json:"approver_name"`
	ProofImage    string         `json:"proof_image"`
	Note          string         `json:"note"`
	BalanceAfter  float64        `json:"balance_after"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

type InventoryItem struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	WarehouseID uint           `json:"warehouse_id"`
	Name        string         `gorm:"not null" json:"name"`
	Category    string         `gorm:"not null" json:"category"` // Weapons, Ammo, Medical, Food, Drink, Illegal, Material, Money, Evidence, Misc
	Image       string         `json:"image"`
	Weight      float64        `json:"weight"`
	Quantity    int            `json:"quantity"`
	Price       float64        `json:"price"`
	Owner       string         `json:"owner"`
	LastUpdated time.Time      `json:"last_updated"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type InventoryLog struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	ItemName    string         `json:"item_name"`
	Action      string         `json:"action"` // Added, Removed, Transferred
	Quantity    int            `json:"quantity"`
	Category    string         `json:"category"`
	ActorName   string         `json:"actor_name"`
	Warehouse   string         `json:"warehouse"`
	Details     string         `json:"details"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type Vehicle struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"not null" json:"name"`
	Plate       string         `gorm:"uniqueIndex;not null" json:"plate"`
	Image       string         `json:"image"`
	Garage      string         `json:"garage"`
	Fuel        float64        `json:"fuel"`
	Engine      float64        `json:"engine"`
	Body        float64        `json:"body"`
	Status      string         `json:"status"` // Stored, Out, Maintenance, Impounded
	Insurance   bool           `json:"insurance"`
	Owner       string         `json:"owner"`
	RepairCost  float64        `json:"repair_cost"`
	LastService time.Time      `json:"last_service"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type VehicleLog struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	VehicleName string         `json:"vehicle_name"`
	Plate       string         `json:"plate"`
	Action      string         `json:"action"` // Stored, Taken, Repaired, Insurance Claim
	ActorName   string         `json:"actor_name"`
	Location    string         `json:"location"`
	Note        string         `json:"note"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type Warehouse struct {
	ID            uint            `gorm:"primaryKey" json:"id"`
	Name          string          `gorm:"not null" json:"name"`
	Location      string          `json:"location"`
	MaxWeight     float64         `json:"max_weight"`
	CurrentWeight float64         `json:"current_weight"`
	ItemCount     int             `json:"item_count"`
	Manager       string          `json:"manager"`
	SecurityLevel string          `json:"security_level"`
	Items         []InventoryItem `gorm:"foreignKey:WarehouseID" json:"items"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
	DeletedAt     gorm.DeletedAt  `gorm:"index" json:"-"`
}

type WarehouseLog struct {
	ID            uint           `gorm:"primaryKey" json:"id"`
	WarehouseName string         `json:"warehouse_name"`
	Action        string         `json:"action"`
	ActorName     string         `json:"actor_name"`
	Description   string         `json:"description"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

type Business struct {
	ID          uint           `gorm:"primaryKey" json:"id"`
	Name        string         `gorm:"not null" json:"name"`
	Type        string         `json:"type"`
	Location    string         `json:"location"`
	Income      float64        `json:"income"`
	Expense     float64        `json:"expense"`
	DailyProfit float64        `json:"daily_profit"`
	Manager     string         `json:"manager"`
	Employees   int            `json:"employees"`
	Status      string         `json:"status"` // Operational, Suspended, Under Inspection
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`
}

type BusinessLog struct {
	ID           uint           `gorm:"primaryKey" json:"id"`
	BusinessName string         `json:"business_name"`
	Action       string         `json:"action"`
	Amount       float64        `json:"amount"`
	ActorName    string         `json:"actor_name"`
	Notes        string         `json:"notes"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

type Property struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Name      string         `gorm:"not null" json:"name"`
	Type      string         `json:"type"` // Gang House, Warehouse, Garage, Business, Money Safe, Storage
	Location  string         `json:"location"`
	Owner     string         `json:"owner"`
	Value     float64        `json:"value"`
	Security  string         `json:"security"`
	HasStash  bool           `json:"has_stash"`
	HasGarage bool           `json:"has_garage"`
	Image     string         `json:"image"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

type ActivityLog struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	ActionType     string         `json:"action_type"` // Deposit, Withdraw, Item Added, Item Removed, Vehicle Stored, Vehicle Taken, Member Joined, Member Left, Promotion, Demote, Login, Logout
	ActorName      string         `json:"actor_name"`
	ActorAvatar    string         `json:"actor_avatar"`
	Title          string         `json:"title"`
	Description    string         `json:"description"`
	Severity       string         `json:"severity"` // Info, Success, Warning, Danger
	TargetRole     string         `json:"target_role"`     // e.g. "Boss,Miniboss" or "All"
	TargetUsername string         `json:"target_username"` // e.g. "vito" or ""
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"-"`
}

type Notification struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Title     string         `json:"title"`
	Message   string         `json:"message"`
	Type      string         `json:"type"` // info, success, warning, danger
	IsRead    bool           `gorm:"default:false" json:"is_read"`
	Link      string         `json:"link"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

type LoginLog struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	Username  string         `json:"username"`
	IP        string         `json:"ip"`
	UserAgent string         `json:"user_agent"`
	Status    string         `json:"status"` // Success, Failed
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"`
}

type GangVault struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	CurrentBalance float64   `gorm:"default:0" json:"current_balance"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type WeeklyDues struct {
	ID         uint           `gorm:"primaryKey" json:"id"`
	MemberID   uint           `json:"member_id"`
	Member     Member         `gorm:"foreignKey:MemberID" json:"member"`
	Year       int            `json:"year"`
	WeekNumber int            `json:"week_number"`
	Amount     float64        `gorm:"default:30000" json:"amount"`
	Status     string         `gorm:"default:'Unpaid'" json:"status"` // Paid, Unpaid
	ProofImage string         `json:"proof_image"`
	PaidAt     *time.Time     `json:"paid_at"`
	Note       string         `json:"note"`
	CreatedAt  time.Time      `json:"created_at"`
	UpdatedAt  time.Time      `json:"updated_at"`
	DeletedAt  gorm.DeletedAt `gorm:"index" json:"-"`
}
