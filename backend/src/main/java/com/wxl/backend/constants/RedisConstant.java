package com.wxl.backend.constants;

public class RedisConstant {

    private RedisConstant() {}

    public static final String REDIS_KEY_PREFIX = "ai_topic:";

    public static final String REDIS_KEY_ACCOUNT_LOCK = REDIS_KEY_PREFIX + "account_lock:";

    /**
     * 登录失败计数 key 前缀，完整 key 为：ai_topic:login_fail:{username}
     */
    public static final String REDIS_KEY_LOGIN_FAIL = REDIS_KEY_PREFIX + "login_fail:";

    /**
     * 登录失败次数上限，达到后锁定账号
     */
    public static final int LOGIN_FAIL_MAX_COUNT = 5;

    /**
     * 登录失败计数 Redis key 过期时间（30 分钟，单位：秒）
     */
    public static final long LOGIN_FAIL_EXPIRE_SECONDS = 30 * 60L;


    public static final Integer REDIS_KEY_EXPIRES_ONE_MIN = 60 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_ONE_HOUR = 60 * 60 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_TEN_SEC = 10 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_THIRTY_MIN = 30 * 60 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_FIVE_MIN = 5 * 60 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_ONE_DAY = 24 * 60 * 60 * 1000;

    public static final Integer REDIS_KEY_EXPIRES_THIRTY_MIN_LONG = 30 * 60;
}
