package pe.cibertec.prevencion;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.*;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.core.Authentication;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.RequestMatcher;
import static org.springframework.http.HttpMethod.*;

@Configuration
class GestionSecurity {
    private final GestionStore store;
    final Set<String> admins;
    final boolean enabled,local;
    private final String id, secret;
    GestionSecurity(GestionStore store, @Value("${CARIDAD_ADMINS:}") String list,
            @Value("${GOOGLE_CLIENT_ID:}") String id, @Value("${GOOGLE_CLIENT_SECRET:}") String secret,org.springframework.core.env.Environment env) {
        this.store=store;
        this.id=id.trim();
        local=LocalPanel.active(env);this.secret=local?env.getProperty("CARIDAD_LOCAL_PASSWORD"):secret.trim();
        admins=local?Set.of("admin"):Arrays.stream(list.toLowerCase(Locale.ROOT).split(",")).map(String::trim)
            .filter(s->s.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")).collect(Collectors.toUnmodifiableSet());
        enabled=local||store.ready() && !admins.isEmpty() && !this.id.isBlank() && !this.secret.isBlank();
    }

    String email(Authentication auth) {
        if(local && auth!=null && auth.isAuthenticated() && auth.getAuthorities().stream().anyMatch(x->x.getAuthority().equals("ROLE_LOCAL_ADMIN")))return "admin";
        if(!enabled || auth==null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof OidcUser user)) return "";
        return verified(user);
    }
    String verified(OidcUser user) {
        var token=user.getIdToken();
        if(!Boolean.TRUE.equals(token.getEmailVerified()) || token.getEmail()==null ||
           token.getIssuer()==null || !"https://accounts.google.com".equals(token.getIssuer().toString())) return "";
        return token.getEmail().trim().toLowerCase(Locale.ROOT);
    }
    boolean allowed(String email) {
        return enabled && !email.isBlank() && admins.contains(email);
    }

    @Bean @org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication SecurityFilterChain web(HttpSecurity http) throws Exception {
        // All mutations in the new module use session-bound CSRF tokens.
        http.csrf(c->c.ignoringRequestMatchers("/api/v1/prevencion/**","/api/health","/api/territorios","/api/guias",
           "/api/mochila","/api/contexto","/api/avisos","/api/mapas","/api/mapas/**","/api/centros","/api/cortes",
           "/api/dengue","/api/config","/api/geometria","/api/v1/assistant"));
        http.authorizeHttpRequests(a->a
            .requestMatchers("/api/gestion/**").access((auth,ctx)->new AuthorizationDecision(allowed(email(auth.get()))))
            .anyRequest().permitAll());
        http.exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->res.setStatus(401)));
        http.logout(l->l.logoutUrl("/gestion/salir").logoutSuccessHandler((req,res,a)->res.setStatus(204))
            .invalidateHttpSession(true).deleteCookies("JSESSIONID"));
        if(local){LocalPanel.login(http,secret);}else if(enabled) {
            var registration=CommonOAuth2Provider.GOOGLE.getBuilder("google").clientId(id).clientSecret(secret)
                .scope("openid","email").build();
            var repo=new InMemoryClientRegistrationRepository(registration);
            var loader=new OidcUserService();
            http.oauth2Login(o->o.clientRegistrationRepository(repo).loginPage("/admin")
                .userInfoEndpoint(u->u.oidcUserService(request->{
                    var user=loader.loadUser(request);
                    if(!allowed(verified(user))) throw new OAuth2AuthenticationException(new OAuth2Error("access_denied"));
                    return user;
                })).defaultSuccessUrl("/admin",true).failureUrl("/admin?denegado=1"));
        }
        return http.build();
    }
}

