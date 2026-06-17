package com.wxl.backend.config.satoken;

import cn.dev33.satoken.interceptor.SaInterceptor;
import cn.dev33.satoken.router.SaRouter;
import cn.dev33.satoken.stp.StpUtil;
import com.wxl.backend.constants.ResourceConstants;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Sa-Token 配置
 * 注册 SaInterceptor，对所有路径强制登录校验，白名单除外
 */
@Configuration
public class SaTokenConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new SaInterceptor(handler -> {
            // 对除白名单外的所有路径强制登录校验
            SaRouter.match("/**")
                    .notMatch(ResourceConstants.RESOURCE_ALLOW_URLS)
                    .check(r -> StpUtil.checkLogin());
        })).addPathPatterns("/**");
    }
}
