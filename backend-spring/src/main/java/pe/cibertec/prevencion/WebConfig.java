package pe.cibertec.prevencion;

import java.io.IOException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.dao.DataAccessException;

@Configuration
class WebConfig {
    @Bean FilterRegistrationBean<OncePerRequestFilter> publicApi(){var f=new OncePerRequestFilter(){@Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)throws ServletException,IOException{res.setHeader("Cache-Control","no-store");if(!req.getMethod().equals("GET")){res.setStatus(405);res.setContentType("application/json;charset=UTF-8");res.getWriter().write("{\"error\":\"API pública de solo lectura\"}");return;}chain.doFilter(req,res);}};var registration=new FilterRegistrationBean<OncePerRequestFilter>(f);registration.addUrlPatterns("/api/v1/prevencion/*","/api/health","/api/territorios","/api/guias","/api/mochila","/api/contexto","/api/avisos","/api/mapas","/api/mapas/*","/api/centros","/api/cortes","/api/dengue","/api/config","/api/geometria");return registration;}
}
@Controller
class SpaController {
    @GetMapping({"/","/prevencion","/prevencion/","/prevencion/preparacion","/prevencion/avisos","/alertas","/gestion/alertas-emergencia","/prevencion/mapas","/prevencion/mochila","/prevencion/evacuacion","/prevencion/salud","/prevencion/donaciones","/prevencion/emergencias","/donaciones","/contactos","/comunidad","/clima","/actualidad","/incidencia","/reportes","/asistente","/transparencia","/admin","/admin/comunidad","/gestion","/gestion/prevencion","/gestion/incidencias","/reportes/basico","/seguimiento","/seguimiento/{code}","/panel"})
    String index(){return "forward:/index.html";}
}
@RestControllerAdvice(assignableTypes=PreventionController.class)
class ApiErrors {
    @ExceptionHandler(IllegalArgumentException.class) ResponseEntity<?> invalid(IllegalArgumentException e){return ResponseEntity.badRequest().body(Json.obj("error",e.getMessage()));}
    @ExceptionHandler(DataAccessException.class) ResponseEntity<?> unavailable(DataAccessException e){return ResponseEntity.status(503).body(Json.obj("error","No se pudo consultar PostgreSQL. Revisa la configuración y la conexión."));}
}
