# Local/dev reference — wire to Neon, Upstash, or cloud K8s when deploying.

terraform {
  required_version = ">= 1.5"

  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

variable "environment" {
  type        = string
  description = "Deployment environment (dev, staging, prod)"
  default     = "dev"
}

variable "project_name" {
  type        = string
  description = "Resource name prefix"
  default     = "ai-gateway"
}

variable "database_url" {
  type        = string
  description = "Postgres connection URL (e.g. Neon)"
  sensitive   = true
  default     = ""
}

variable "redis_url" {
  type        = string
  description = "Redis connection URL (e.g. Upstash)"
  sensitive   = true
  default     = ""
}

resource "random_password" "admin_key" {
  length  = 32
  special = false
}

locals {
  name = "${var.project_name}-${var.environment}"
}

output "environment" {
  value = var.environment
}

output "resource_prefix" {
  value = local.name
}

output "admin_api_key" {
  value     = random_password.admin_key.result
  sensitive = true
}

output "database_configured" {
  value = var.database_url != ""
}

output "redis_configured" {
  value = var.redis_url != ""
}

output "deploy_notes" {
  value = <<-EOT
    Set DATABASE_URL and REDIS_URL, then apply K8s manifests from infra/k8s/.
    Gateway image: ghcr.io/<org>/ai-gateway (see .github/workflows/deploy.yml).
  EOT
}
