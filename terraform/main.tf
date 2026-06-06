locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

# 1. Resource Group
resource "azurerm_resource_group" "rg" {
  name     = "rg-${local.name_prefix}"
  location = var.location
  tags = {
    Environment = var.environment
    Project     = var.project_name
  }
}

# 2. Azure Key Vault
data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "kv" {
  name                        = "kv-${local.name_prefix}"
  location                    = azurerm_resource_group.rg.location
  resource_group_name         = azurerm_resource_group.rg.name
  enabled_for_disk_encryption = true
  tenant_id                   = data.azurerm_client_config.current.tenant_id
  soft_delete_retention_days  = 7
  purge_protection_enabled    = false
  sku_name                    = "standard"

  access_policy {
    tenant_id = data.azurerm_client_config.current.tenant_id
    object_id = data.azurerm_client_config.current.object_id

    secret_permissions = [
      "Get", "List", "Set", "Delete", "Purge", "Recover"
    ]
  }
}

# 3. Azure SQL Database
resource "azurerm_mssql_server" "sql_server" {
  name                         = "sql-${local.name_prefix}"
  resource_group_name          = azurerm_resource_group.rg.name
  location                     = azurerm_resource_group.rg.location
  version                      = "12.0"
  administrator_login          = var.sql_admin_username
  administrator_login_password = var.sql_admin_password
}

# Firewall rule to allow Azure Services (App Service) to connect to SQL Database
resource "azurerm_mssql_firewall_rule" "allow_azure_services" {
  name             = "AllowAzureServices"
  server_id        = azurerm_mssql_server.sql_server.id
  start_ip_address = "0.0.0.0"
  end_ip_address   = "0.0.0.0"
}

resource "azurerm_mssql_database" "sql_db" {
  name           = "db-lendwise"
  server_id      = azurerm_mssql_server.sql_server.id
  collation      = "SQL_Latin1_General_CP1_CI_AS"
  license_type   = "BasePrice"
  max_size_gb    = 2
  sku_name       = "Basic" # Low cost tier for Dev/Demo
  zone_redundant = false
}

# 4. Azure Service Bus
resource "azurerm_servicebus_namespace" "sb" {
  name                = "sbns-${local.name_prefix}"
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
  sku                 = "Standard"
}

resource "azurerm_servicebus_queue" "sb_queue" {
  name         = "loan-submissions-queue"
  namespace_id = azurerm_servicebus_namespace.sb.id
}

resource "azurerm_servicebus_namespace_authorization_rule" "sb_auth" {
  name         = "LendWiseAuthRule"
  namespace_id = azurerm_servicebus_namespace.sb.id
  listen       = true
  send         = true
  manage       = false
}

# 5. Azure OpenAI Cognitive Account
resource "azurerm_cognitive_account" "openai" {
  name                = "openai-${local.name_prefix}"
  location            = "eastus" # OpenAI services location availability
  resource_group_name = azurerm_resource_group.rg.name
  kind                = "OpenAI"
  sku_name            = "S0"
}

resource "azurerm_cognitive_deployment" "gpt4_deployment" {
  name                 = "gpt-4"
  cognitive_account_id = azurerm_cognitive_account.openai.id
  model {
    format  = "OpenAI"
    name    = "gpt-4"
    version = "0613"
  }
  scale {
    type = "Standard"
  }
}

# 6. Azure App Service Plan & Web App (Backend API)
resource "azurerm_service_plan" "asp" {
  name                = "asp-${local.name_prefix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  os_type             = "Linux"
  sku_name            = "B1" # Cost-efficient basic tier
}

resource "azurerm_linux_web_app" "web_api" {
  name                = "api-${local.name_prefix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  service_plan_id     = azurerm_service_plan.asp.id

  site_config {
    always_on        = false
    application_stack {
      dotnet_version = "8.0"
    }
  }

  app_settings = {
    "ConnectionStrings__DefaultConnection" = "Server=tcp:${azurerm_mssql_server.sql_server.fully_qualified_domain_name},1433;Initial Catalog=${azurerm_mssql_database.sql_db.name};Persist Security Info=False;User ID=${var.sql_admin_username};Password=${var.sql_admin_password};MultipleActiveResultSets=True;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;"
    "ServiceBus__ConnectionString"          = azurerm_servicebus_namespace_authorization_rule.sb_auth.primary_connection_string
    "ServiceBus__QueueName"                 = azurerm_servicebus_queue.sb_queue.name
    "ServiceBus__UseMock"                  = "false"
    "AzureOpenAi__Endpoint"                = azurerm_cognitive_account.openai.endpoint
    "AzureOpenAi__ApiKey"                  = azurerm_cognitive_account.openai.primary_access_key
    "AzureOpenAi__DeploymentName"          = azurerm_cognitive_deployment.gpt4_deployment.name
    "AzureOpenAi__UseMock"                  = "false"
  }
}

# 7. Azure Static Web App (Frontend React Client)
resource "azurerm_static_site" "static_web" {
  name                = "web-${local.name_prefix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = "eastus2" # Static web apps region availability
  sku_tier            = "Free"
  sku_size            = "Free"
}
