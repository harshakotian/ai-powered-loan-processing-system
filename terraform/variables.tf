variable "project_name" {
  type        = string
  description = "Project prefix for resource naming consistency"
  default     = "lendwise"
}

variable "environment" {
  type        = string
  description = "Target deployment environment"
  default     = "dev"
}

variable "location" {
  type        = string
  description = "Target Azure primary region location"
  default     = "eastus"
}

variable "sql_admin_username" {
  type        = string
  description = "Administrator login username for SQL Server"
  default     = "lendwiseadmin"
}

variable "sql_admin_password" {
  type        = string
  description = "Administrator login password for SQL Server"
  sensitive   = true
  default     = "P@ssw0rdSecure123!"
}
