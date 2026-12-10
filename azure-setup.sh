#!/usr/bin/env bash
# Eenmalige Azure-inrichting voor mijn portfolio (WPFW opdracht 6).
# Uitvoeren in Azure Cloud Shell (Bash):  sed -i 's/\r$//' azure-setup.sh && bash azure-setup.sh
# Mag opnieuw gestart worden: wat al bestaat wordt overgeslagen.
set -euo pipefail

LOC=${LOC:-swedencentral}          # andere regio: LOC=westeurope bash azure-setup.sh
RG=rg-wpfw-portfolio
ENV=cae-portfolio-std
API_APP=portfolio-api
WEB_APP=portfolio-web
SQL_ADMIN=portfolioadmin
GH_REPO=MMesto/MywebAPI-opdr5
GH_ID=id-github-deploy

# registry- en SQL-servernaam moeten wereldwijd uniek zijn: vast nummer erachter
# hergebruik het nummer van een registry die al bestaat (Cloud Shell vergeet bestanden)
if [ ! -f ~/.portfolio-suffix ]; then
  BESTAAND=$(az acr list -g $RG --query "[0].name" -o tsv 2>/dev/null || true)
  if [ -n "$BESTAAND" ]; then echo "${BESTAAND#mestoportfolio}" > ~/.portfolio-suffix
  else echo $(( RANDOM % 9000 + 1000 )) > ~/.portfolio-suffix; fi
fi
SUFFIX=$(cat ~/.portfolio-suffix)
echo "Registry: mestoportfolio$SUFFIX"
ACR=mestoportfolio$SUFFIX
SQL_SERVER=mesto-portfolio-sql-$SUFFIX

read -r -s -p "Kies een SQL-wachtwoord (min. 8 tekens, hoofdletter, kleine letter, cijfer, teken; geen ; \" of \$): " SQL_WACHTWOORD; echo

bestaat() { "$@" >/dev/null 2>&1; }
stap() { echo; echo "== $*"; }

stap "0 containerapp-extensie (voor --environment-mode) en providers registreren (kan een paar minuten duren)"
az extension add --name containerapp --upgrade --allow-preview true --yes -o none
for p in Microsoft.App Microsoft.ContainerRegistry Microsoft.Sql Microsoft.ManagedIdentity; do
  az provider register -n "$p" --wait
done

stap "1 resource group, registry en Container Apps-omgeving ($LOC)"
az group create -n $RG -l "$LOC" -o none
bestaat az acr show -n $ACR -g $RG || az acr create -g $RG -n $ACR --sku Basic --admin-enabled false -o none
# expliciet een gewone omgeving (WorkloadProfiles): een "express"-omgeving kan geen images
# ophalen met een system-assigned managed identity
bestaat az containerapp env show -n $ENV -g $RG || az containerapp env create -g $RG -n $ENV -l "$LOC" \
  --environment-mode WorkloadProfiles --logs-destination none -o none
MODE=$(az containerapp env show -n $ENV -g $RG --query properties.environmentMode -o tsv 2>/dev/null || true)
if [ "${MODE,,}" = "express" ]; then
  echo "FOUT: $ENV is een express-omgeving. Verwijder hem en start het script opnieuw."; exit 1
fi

stap "2 twee Container Apps, eerst met een quickstart-image (de workflow zet daarna mijn images erin)"
bestaat az containerapp show -n $API_APP -g $RG || az containerapp create -g $RG -n $API_APP --environment $ENV \
  --image mcr.microsoft.com/k8se/quickstart:latest --target-port 80 --ingress internal \
  --min-replicas 1 --max-replicas 1 --system-assigned -o none
bestaat az containerapp show -n $WEB_APP -g $RG || az containerapp create -g $RG -n $WEB_APP --environment $ENV \
  --image mcr.microsoft.com/k8se/quickstart:latest --target-port 80 --ingress external \
  --min-replicas 0 --max-replicas 1 --system-assigned -o none

stap "3 beide apps mogen images ophalen uit de registry (AcrPull via managed identity)"
ACR_ID=$(az acr show -n $ACR --query id -o tsv)
for APP in $API_APP $WEB_APP; do
  PRINCIPAL=$(az containerapp show -g $RG -n $APP --query identity.principalId -o tsv)
  az role assignment create --assignee-object-id "$PRINCIPAL" --assignee-principal-type ServicePrincipal \
    --role AcrPull --scope "$ACR_ID" -o none || echo "   (AcrPull bestond al voor $APP)"
  az containerapp registry set -g $RG -n $APP --server $ACR.azurecr.io --identity system -o none
done

stap "4 Azure SQL Database met het gratis aanbod"
if bestaat az sql server show -n $SQL_SERVER -g $RG; then
  az sql server update -n $SQL_SERVER -g $RG --admin-password "$SQL_WACHTWOORD" -o none
else
  az sql server create -g $RG -n $SQL_SERVER -l "$LOC" --admin-user $SQL_ADMIN --admin-password "$SQL_WACHTWOORD" -o none
fi
bestaat az sql db show -n PortfolioDb -s $SQL_SERVER -g $RG || az sql db create -g $RG -s $SQL_SERVER -n PortfolioDb \
  -e GeneralPurpose -f Gen5 -c 2 --compute-model Serverless --backup-storage-redundancy Local \
  --use-free-limit true --free-limit-exhaustion-behavior AutoPause -o none

stap "   firewall: alleen de uitgaande IP-adressen van de API"
i=0
for IP in $(az containerapp show -g $RG -n $API_APP --query "properties.outboundIpAddresses[]" -o tsv); do
  i=$((i+1))
  az sql server firewall-rule create -g $RG -s $SQL_SERVER -n api-uit-$i --start-ip-address "$IP" --end-ip-address "$IP" -o none
done
if [ $i -eq 0 ]; then
  echo "   Geen uitgaande IP's gevonden: Azure-diensten toestaan als noodoplossing"
  az sql server firewall-rule create -g $RG -s $SQL_SERVER -n AllowAzureServices --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0 -o none
fi

stap "5 connectionstring als secret + instellingen van de API"
az containerapp secret set -g $RG -n $API_APP --secrets \
  "portfolio-db=Server=tcp:$SQL_SERVER.database.windows.net,1433;Initial Catalog=PortfolioDb;User ID=$SQL_ADMIN;Password=$SQL_WACHTWOORD;Encrypt=True;TrustServerCertificate=False;Connection Timeout=60;" -o none
az containerapp update -g $RG -n $API_APP --set-env-vars \
  ASPNETCORE_ENVIRONMENT=Production \
  ConnectionStrings__PortfolioDb=secretref:portfolio-db \
  ASPNETCORE_FORWARDEDHEADERS_ENABLED=true -o none

stap "6 identiteit voor GitHub Actions (OIDC, geen wachtwoord in GitHub)"
bestaat az identity show -g $RG -n $GH_ID || az identity create -g $RG -n $GH_ID -o none
GH_PRINCIPAL=$(az identity show -g $RG -n $GH_ID --query principalId -o tsv)
bestaat az identity federated-credential show -g $RG --identity-name $GH_ID -n github-azure || \
  az identity federated-credential create -g $RG --identity-name $GH_ID -n github-azure \
    --issuer https://token.actions.githubusercontent.com \
    --subject "repo:$GH_REPO:environment:azure" \
    --audiences api://AzureADTokenExchange -o none
az role assignment create --assignee-object-id "$GH_PRINCIPAL" --assignee-principal-type ServicePrincipal \
  --role Contributor --scope "$(az group show -n $RG --query id -o tsv)" -o none || echo "   (Contributor bestond al)"
az role assignment create --assignee-object-id "$GH_PRINCIPAL" --assignee-principal-type ServicePrincipal \
  --role AcrPush --scope "$ACR_ID" -o none || echo "   (AcrPush bestond al)"

WEB_FQDN=$(az containerapp show -g $RG -n $WEB_APP --query properties.configuration.ingress.fqdn -o tsv)
echo
echo "================ KLAAR ================"
echo "Website (nu nog de quickstart-pagina): https://$WEB_FQDN"
echo "SQL-server: $SQL_SERVER.database.windows.net   (gebruiker: $SQL_ADMIN)"
echo
echo "GitHub → Settings → Environments → azure → Variables:"
echo "AZURE_CLIENT_ID=$(az identity show -g $RG -n $GH_ID --query clientId -o tsv)"
echo "AZURE_TENANT_ID=$(az account show --query tenantId -o tsv)"
echo "AZURE_SUBSCRIPTION_ID=$(az account show --query id -o tsv)"
echo "RESOURCE_GROUP=$RG"
echo "ACR_NAME=$ACR"
echo "ACR_LOGIN_SERVER=$ACR.azurecr.io"
echo "API_APP=$API_APP"
echo "WEB_APP=$WEB_APP"
