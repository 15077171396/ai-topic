package com.wxl.backend.config.web;

import com.wxl.backend.config.file.FileStorageProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class FileWebConfig implements WebMvcConfigurer {

    private final FileStorageProperties fileStorageProperties;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String projectPath = System.getProperty("user.dir");

        // 1. 项目内置静态资源目录映射：/static/** -> {projectPath}/static/
        String staticPath = Paths.get(projectPath, "static").toAbsolutePath().normalize().toString();
        String staticLocation = "file:/" + staticPath.replace("\\", "/") + "/";

        log.info("========== 静态资源配置 ==========");
        log.info("user.dir: {}", projectPath);
        log.info("staticPath: {}", staticPath);
        log.info("resource location: {}", staticLocation);
        log.info("==================================");

        registry.addResourceHandler("/static/**")
                .addResourceLocations(staticLocation)
                .setCachePeriod(0);

        // 2. 文件存储目录映射：{urlPrefix}/** -> 存储路径
        FileStorageProperties.Local localConfig = fileStorageProperties.getLocal();
        String storagePath = localConfig.getPath();
        Path storageFullPath = Paths.get(storagePath).isAbsolute()
                ? Paths.get(storagePath)
                : Paths.get(projectPath, storagePath);
        String storageLocation = "file:/" + storageFullPath.toAbsolutePath().normalize().toString().replace("\\", "/") + "/";

        log.info("========== 文件存储配置 ==========");
        log.info("storage type: {}", fileStorageProperties.getType());
        log.info("storagePath: {}", storageFullPath);
        log.info("storageLocation: {}", storageLocation);
        log.info("urlPrefix: {}", localConfig.getUrlPrefix());
        log.info("==================================");

        registry.addResourceHandler(localConfig.getUrlPrefix() + "/**")
                .addResourceLocations(storageLocation)
                .setCachePeriod(0);
    }
}
