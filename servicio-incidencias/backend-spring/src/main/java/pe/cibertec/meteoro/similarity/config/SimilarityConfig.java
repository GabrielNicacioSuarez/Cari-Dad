package pe.cibertec.meteoro.similarity.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(RelatedReportsProperties.class)
public class SimilarityConfig {
}
