package services

import (
	"bytes"
	"encoding/json"
	"net/http"
	"time"
)

type DiscordEmbed struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Color       int    `json:"color"`
	Timestamp   string `json:"timestamp"`
}

type DiscordPayload struct {
	Username  string         `json:"username"`
	AvatarURL string         `json:"avatar_url"`
	Embeds    []DiscordEmbed `json:"embeds"`
}

func SendDiscordWebhook(webhookURL, title, message string, isDanger bool) {
	if webhookURL == "" || webhookURL == "https://discord.com/api/webhooks/demo/gangledger" {
		return
	}

	color := 13148748 // Gold #C8A24C
	if isDanger {
		color = 15158332 // Red #E74C3C
	}

	payload := DiscordPayload{
		Username:  "GANG LEDGER HUD",
		AvatarURL: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop",
		Embeds: []DiscordEmbed{
			{
				Title:       title,
				Description: message,
				Color:       color,
				Timestamp:   time.Now().Format(time.RFC3339),
			},
		},
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return
	}

	req, err := http.NewRequest("POST", webhookURL, bytes.NewBuffer(body))
	if err != nil {
		return
	}
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Do(req)
	if err == nil {
		defer resp.Body.Close()
	}
}
