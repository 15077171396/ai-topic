package com.wxl.backend.utils;

import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.BusinessException;
import eu.bitwalker.useragentutils.UserAgent;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.net.InetAddress;
import java.net.UnknownHostException;

/**
 * ip工具类
 */
@Slf4j
@SuppressWarnings("all")
public class IpUtils {

    /**
     * 获取用户ip地址
     * @return ip地址
     */
    public static String getIpAddress() {
        // 每次调用时动态获取当前请求的request
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes == null) {
            return "127.0.0.1"; // 返回默认值，避免NPE
        }
        HttpServletRequest request = attributes.getRequest();
        String ipAddress = null;
        try {
            ipAddress = request.getHeader("x-forwarded-for");
            if (ipAddress == null || ipAddress.length() == 0 || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getHeader("Proxy-Client-IP");
            }
            if (ipAddress == null || ipAddress.length() == 0 || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getHeader("WL-Proxy-Client-IP");
            }
            if (ipAddress == null || ipAddress.length() == 0 || "unknown".equalsIgnoreCase(ipAddress)) {
                ipAddress = request.getRemoteAddr();
                if ("127.0.0.1".equals(ipAddress)) {
                    // 根据网卡取本机配置的IP
                    InetAddress inet = null;
                    try {
                        inet = InetAddress.getLocalHost();
                    } catch (UnknownHostException e) {
                        e.printStackTrace();
                    }
                    ipAddress = inet.getHostAddress();
                }
            }
            // 对于通过多个代理的情况，第一个IP为客户端真实IP,多个IP按照','分割
            if (ipAddress != null && ipAddress.length() > 15) {
                // = 15
                if (ipAddress.indexOf(",") > 0) {
                    ipAddress = ipAddress.substring(0, ipAddress.indexOf(","));
                }
            }
        } catch (Exception e) {
            ipAddress = "";
        }

        if (ipAddress == null || ipAddress.isEmpty()) {
            throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR);
        }
        // 替换IPv6中的冒号为下划线
        return ipAddress.replace(":", "_");
    }

    /**
     * 解析ip地址
     * 注意：已移除百度开放API调用（该API已不稳定），返回空字符串
     * 未来可接入本地IP库（如ip2region）进行离线解析
     *
     * @param ipAddress ip地址
     * @return 解析后的ip地址
     */
    public static String getIpSource(String ipAddress) {
        if (ipAddress == null || ipAddress.isEmpty()) {
            return "未知";
        }
        // 内网IP直接返回
        if (isInnerIp(ipAddress)) {
            return "内网IP";
        }
        // 暂时返回空字符串，未来可接入本地IP库
        return "";
    }

    /**
     * 判断是否为内网IP
     * @param ipAddress IP地址
     * @return 是否为内网IP
     */
    private static boolean isInnerIp(String ipAddress) {
        if (ipAddress == null || ipAddress.isEmpty()) {
            return false;
        }
        return ipAddress.startsWith("127.") || ipAddress.startsWith("10.") 
            || ipAddress.startsWith("192.168.") 
            || (ipAddress.startsWith("172.") && isPrivate172(ipAddress))
            || ipAddress.equals("0:0:0:0:0:0:0:1") || ipAddress.equals("::1");
    }

    /**
     * 判断是否为172.16-31开头的内网IP
     * @param ipAddress IP地址
     * @return 是否为172内网IP
     */
    private static boolean isPrivate172(String ipAddress) {
        try {
            String[] parts = ipAddress.split("\\.");
            if (parts.length < 2) return false;
            int second = Integer.parseInt(parts[1]);
            return second >= 16 && second <= 31;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    /**
     * 获取访问设备
     *
     * @return {@link UserAgent} 访问设备
     */
    public static UserAgent getUserAgent(){
        // 每次调用时动态获取当前请求的request
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes == null) {
            return null;
        }
        HttpServletRequest request = attributes.getRequest();
        return UserAgent.parseUserAgentString(request.getHeader("User-Agent"));
    }

    /**
     * 处理IP地址，替换特殊字符
     * @param ip IP地址
     * @return 格式化后的IP地址
     */
    public static String formatIpForRedisKey(String ip) {
        if (ip == null || ip.isEmpty()) {
            throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR);
        }
        // 替换IPv6中的冒号为下划线
        return ip.replace(":", "_");
    }

}
