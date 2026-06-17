package com.wxl.backend.utils;

import cn.hutool.core.util.RandomUtil;

/**
 * UUID生成工具类
 */
public class UUIDUtil {

    /**
     * 生成的UUID 例：2366807643956741
     */
    public static String getPureNumber(int len){
        return RandomUtil.randomNumbers(len);
    }

}