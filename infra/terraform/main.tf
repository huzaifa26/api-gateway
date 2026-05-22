# Optional: extend for cloud Postgres/Redis when moving off local Docker.
terraform {
  required_version = ">= 1.5"
}

variable "environment" {
  type    = string
  default = "dev"
}

output "environment" {
  value = var.environment
}
