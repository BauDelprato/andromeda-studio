# Etapa 1: compilación (SDK de .NET 10)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copiar primero el .csproj para aprovechar la caché de Docker
COPY ["Andromeda.Api/Andromeda.Api.csproj", "Andromeda.Api/"]
RUN dotnet restore "Andromeda.Api/Andromeda.Api.csproj"

# Copiar el resto del código y publicar en Release
COPY ["Andromeda.Api/", "Andromeda.Api/"]
WORKDIR "/src/Andromeda.Api"
RUN dotnet publish "Andromeda.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Etapa 2: runtime liviano (ASP.NET Core 10)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# tzdata es necesario para que exista "America/Argentina/Buenos_Aires" en Linux
USER root
RUN apt-get update && apt-get install -y --no-install-recommends tzdata && rm -rf /var/lib/apt/lists/*

# Puerto HTTP que expone el contenedor
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

COPY --from=build /app/publish .
USER app

ENTRYPOINT ["dotnet", "Andromeda.Api.dll"]