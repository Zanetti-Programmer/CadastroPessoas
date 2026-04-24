using System.Net;
using System.Text.Json;

namespace CadastroPessoas.Middleware;

public class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro não tratado em {Path}", ctx.Request.Path);
            ctx.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
            ctx.Response.ContentType = "application/json";
            var json = JsonSerializer.Serialize(new { erro = "Ocorreu um erro interno. Tente novamente." });
            await ctx.Response.WriteAsync(json);
        }
    }
}
