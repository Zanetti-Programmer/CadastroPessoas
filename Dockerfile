FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["CadastroPessoas/CadastroPessoas.csproj", "CadastroPessoas/"]
RUN dotnet restore "CadastroPessoas/CadastroPessoas.csproj"
COPY . .
WORKDIR "/src/CadastroPessoas"
RUN dotnet publish -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "CadastroPessoas.dll"]
