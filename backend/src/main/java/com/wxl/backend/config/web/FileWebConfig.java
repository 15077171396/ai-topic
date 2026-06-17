package com.wxl.backend.config.web;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

@Slf4j
@Configuration
public class FileWebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String projectPath = System.getProperty("user.dir");
        String staticPath = Paths.get(projectPath, "static").toAbsolutePath().normalize().toString();
        String location = "file:/" + staticPath.replace("\\", "/") + "/";

        log.info("========== 静态资源配置 ==========");
        log.info("user.dir: {}", projectPath);
        log.info("staticPath: {}", staticPath);
        log.info("resource location: {}", location);
        log.info("==================================");

        registry.addResourceHandler("/static/**")
                .addResourceLocations(location)
                .setCachePeriod(0);
    }
}
