package com.wxl.backend.constants;
/**
 * 资源开放常量
 * */
public class ResourceConstants {
    /**
     * 私有构造器防止实例化
     * */
    private ResourceConstants() {}

    /**
     * 允许访问的资源路径（无需登录即可访问）
     * 注意：路径不含 context-path（/api），由 SaInterceptor 在 context-path 之后匹配
     */
    public static final String[] RESOURCE_ALLOW_URLS = {
            // 登录接口
            "/user/login",
            // knife4j / swagger 文档
            "/doc.html",
            "/doc.html/**",
            "/webjars/**",
            "/swagger-resources/**",
            "/v3/api-docs/**",
            // 静态资源
            "/favicon.ico",
            "/static/**",
            // actuator 健康检查（如需开放）
            "/actuator/health"
    };

}
