package com.editor.auth.config;

import cn.dev33.satoken.context.SaHolder;
import cn.dev33.satoken.interceptor.SaInterceptor;
import cn.dev33.satoken.router.SaRouter;
import cn.dev33.satoken.stp.StpUtil;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class SaTokenConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new SaInterceptor(handle -> {
            // 放行OPTIONS预检请求
            if ("OPTIONS".equals(SaHolder.getRequest().getMethod())) {
                return;
            }
            // 放行登录注册接口、健康检查接口和图片接口（图片接口在 Controller 中手动验证 token）
            SaRouter.notMatch("/api/auth/login", "/api/auth/register", "/api/ping", "/api/health", "/api/fs/image", "/error")
                    .check(r -> StpUtil.checkLogin());
        })).addPathPatterns("/api/**");
    }
}