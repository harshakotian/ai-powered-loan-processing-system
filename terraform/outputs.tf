output "resource_group_name" {
  value       = azurerm_resource_group.rg.name
  description = "Provisioned resource group name"
}

output "sql_server_fqdn" {
  value       = azurerm_mssql_server.sql_server.fully_qualified_domain_name
  description = "The fully qualified domain name of the SQL Server"
}

output "service_bus_queue_name" {
  value       = azurerm_servicebus_queue.sb_queue.name
  description = "The queue name for loan submissions"
}

output "openai_endpoint" {
  value       = azurerm_cognitive_account.openai.endpoint
  description = "The Azure OpenAI Endpoint URL"
}

output "backend_api_url" {
  value       = "https://${azurerm_linux_web_app.web_api.default_hostname}"
  description = "The default URL of the backend API Web App"
}

output "frontend_static_site_url" {
  value       = "https://${azurerm_static_site.static_web.default_host_name}"
  description = "The default URL of the Static Web App hosting the React client"
}

output "static_site_api_token" {
  value       = azurerm_static_site.static_web.api_key
  sensitive   = true
  description = "Deployment token for Static Web App CI/CD deployment"
}
