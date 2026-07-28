# Build Stage
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Install build tools for CGO if needed (or CGO_ENABLED=0 for static build)
RUN apk add --no-cache gcc musl-dev

# Copy go mod files and download dependencies
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build statically compiled Go binary
RUN CGO_ENABLED=1 go build -o gang-ledger-server ./cmd/server

# Final Runtime Stage
FROM alpine:latest

WORKDIR /app

RUN apk add --no-cache ca-certificates tzdata

# Copy built binary from builder
COPY --from=builder /app/gang-ledger-server /app/gang-ledger-server

# Expose backend port
EXPOSE 8080

# Environment variables
ENV GIN_MODE=release
ENV PORT=8080

# Command to run backend
CMD ["/app/gang-ledger-server"]
