using Microsoft.AspNetCore.Mvc;

namespace CadastroPessoas.Controllers;

public class HomeController : Controller
{
    public IActionResult Index() => View();
}
