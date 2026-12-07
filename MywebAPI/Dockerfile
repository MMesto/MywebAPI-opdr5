# Stap 1: de API bouwen met de .NET SDK
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
# eerst alleen het projectbestand: restore wordt zo hergebruikt als alleen code verandert
COPY MywebAPI/MywebAPI.csproj MywebAPI/
RUN dotnet restore MywebAPI/MywebAPI.csproj
COPY MywebAPI/ MywebAPI/
RUN dotnet publish MywebAPI/MywebAPI.csproj -c Release -o /out --no-restore /p:UseAppHost=false

# Stap 2: alleen de runtime en de gepubliceerde API (geen SDK, geen tests)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=build /out .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "MywebAPI.dll"]
