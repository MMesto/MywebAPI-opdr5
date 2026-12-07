# Stap 1: de React-productiebuild maken (npm run build -> dist)
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stap 2: nginx geeft de gebouwde bestanden en stuurt /api door naar de API
FROM nginxinc/nginx-unprivileged:stable-alpine AS final
COPY --from=build /app/dist /usr/share/nginx/html
COPY frontend/nginx/default.conf.template /etc/nginx/templates/default.conf.template
# lokaal (compose) is de API http://api:8080, op Azure zet de workflow dit op de interne HTTPS-url
ENV API_ORIGIN=http://api:8080
EXPOSE 8080
