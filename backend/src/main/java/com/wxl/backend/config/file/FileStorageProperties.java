package com.wxl.backend.config.file;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 文件存储配置属性
 */
@Data
@Component
@ConfigurationProperties(prefix = "file.storage")
public class FileStorageProperties {

    /** 存储类型：local、cos */
    private String type = "local";

    /** 允许的文件格式（逗号分隔） */
    private String allowedTypes = "doc,docx,pdf";

    /** 最大文件大小（字节），默认20MB */
    private long maxSize = 20L * 1024 * 1024;

    /** 本地存储配置 */
    private Local local = new Local();

    /** 腾讯云COS配置（预留） */
    private Cos cos = new Cos();

    @Data
    public static class Local {
        /** 本地存储根目录 */
        private String path = "./storage";

        /** 文件访问URL前缀 */
        private String urlPrefix = "/files";
    }

    @Data
    public static class Cos {
        private String secretId = "";
        private String secretKey = "";
        private String region = "ap-guangzhou";
        private String bucket = "";
        private String prefix = "document";
    }
}
