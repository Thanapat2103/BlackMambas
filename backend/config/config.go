package config

import (
	"os"
	"strings"
)

type Config struct {
	Port              string
	JWTSecret         string
	DBDriver          string
	DBSource          string
	DiscordWebhookURL string
	TaxRate           float64
	GangName          string
	GangLogo          string
}

func LoadConfig() Config {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "GANG_LEDGER_SUPER_SECRET_KEY_2026_FIVE_M"
	}

	dbDriver := os.Getenv("DB_DRIVER")
	dbSource := os.Getenv("DB_SOURCE")
	if dbSource == "" {
		dbSource = os.Getenv("DATABASE_URL")
	}
	if dbSource == "" {
		dbSource = "gang_ledger.db"
	}

	if strings.HasPrefix(dbSource, "postgres://") || strings.HasPrefix(dbSource, "postgresql://") {
		dbDriver = "postgres"
	}
	if dbDriver == "" {
		dbDriver = "sqlite"
	}

	discordWebhook := os.Getenv("DISCORD_WEBHOOK_URL")
	if discordWebhook == "" {
		discordWebhook = "https://discord.com/api/webhooks/demo/gangledger"
	}

	return Config{
		Port:              port,
		JWTSecret:         jwtSecret,
		DBDriver:          dbDriver,
		DBSource:          dbSource,
		DiscordWebhookURL: discordWebhook,
		TaxRate:           5.0,
		GangName:          "BLACK MAMBAS Familie",
		GangLogo:          "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop",
	}
}
