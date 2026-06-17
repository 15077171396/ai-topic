package com.wxl.backend.utils;

import jakarta.annotation.Resource;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.CollectionUtils;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@Component
public class RedisUtils {

    @Resource
    private RedisTemplate<String, Object> redisTemplate;

    /**
     * 设置缓存（无过期时间）
     * @param key 键
     * @param value 值
     */
    public void set(String key, Object value) {
        redisTemplate.opsForValue().set(key, value);
    }

    /**
     * 设置缓存并设置过期时间
     * @param key 键
     * @param value 值
     * @param timeout 过期时间
     */
    public void set(String key, Object value, long timeout, TimeUnit unit) {
        redisTemplate.opsForValue().set(key, value, timeout, unit);
    }

    /**
     * 设置缓存并设置过期时间
     * 【性能优化】：接受毫秒单位，不需要每次转换时间单位
     * @param key 键
     * @param value 值
     * @param milliseconds 过期时间（毫秒）
     */
    public void set(String key, Object value, long milliseconds) {
        redisTemplate.opsForValue().set(key, value, milliseconds, TimeUnit.MILLISECONDS);
    }

    /**
     * 获取缓存
     * @param key 键
     * @return 值
     */
    public Object get(String key) {
        return redisTemplate.opsForValue().get(key);
    }


    /**
     * 获取缓存
     * @param key 键
     * @return 值
     */
    public String getString(String key) {
        Object obj = redisTemplate.opsForValue().get(key);
        return obj == null ? null : obj.toString();
    }

    /**
     * 获取缓存并刷新过期时间
     * @param key 键
     * @param timeout 新的过期时间
     * @param unit 时间单位
     * @return 值
     */
    public Object getAndRefresh(String key, long timeout, TimeUnit unit) {
        Object value = redisTemplate.opsForValue().get(key);
        if (value != null) {
            redisTemplate.expire(key, timeout, unit);
        }
        return value;
    }

    /**
     * 删除缓存
     * @param key 键
     */
    public void  delete(String key) {
        redisTemplate.delete(key);
    }

    /**
     * 批量删除缓存
     * @param keys 键集合
     * @return 成功删除的数量
     */
    public Long delete(Collection<String> keys) {
        if (CollectionUtils.isEmpty(keys)) {
            return 0L;
        }
        return redisTemplate.delete(keys);
    }

    /**
     * 判断key是否存在
     * @param key 键
     * @return 是否存在（true：存在；false：不存在）
     */
    public Boolean hasKey(String key) {
        return redisTemplate.hasKey(key);
    }

    /**
     * 设置过期时间
     * @param key 键
     * @param timeout 过期时间
     * @param unit 时间单位
     * @return 是否设置成功
     */
    public Boolean expire(String key, long timeout, TimeUnit unit) {
        return redisTemplate.expire(key, timeout, unit);
    }

    /**
     * 获取剩余过期时间（秒）
     * @param key 键
     * @return 剩余过期时间（秒）
     */
    public Long getExpire(String key) {
        return redisTemplate.getExpire(key);
    }

    /**
     * 获取剩余过期时间（带单位）
     * @param key 键
     * @param unit 时间单位
     * @return 剩余过期时间
     */
    public Long getExpire(String key, TimeUnit unit) {
        return redisTemplate.getExpire(key, unit);
    }

    /**
     * 哈希操作 - 放入哈希表
     * @param key 键
     * @param hashKey 哈希键
     * @param value 值
     */
    public void hset(String key, String hashKey, Object value) {
        redisTemplate.opsForHash().put(key, hashKey, value);
    }

    /**
     * 哈希操作 - 获取哈希表中的值
     * @param key 键
     * @param hashKey 哈希键
     * @return 值（如果不存在则返回null）
     */
    public Object hget(String key, String hashKey) {
        return redisTemplate.opsForHash().get(key, hashKey);
    }

    /**
     * 哈希操作 - 获取哈希表中的所有键值对
     * @param key 键
     * @return 所有键值对
     */
    public Map<Object, Object> hgetAll(String key) {
        return redisTemplate.opsForHash().entries(key);
    }

    /**
     * 哈希操作 - 删除哈希表中的键值对
     * @param key 键
     * @param hashKeys 哈希键集合
     * @return 成功删除的数量
     */
    public Long hdel(String key, Object... hashKeys) {
        return redisTemplate.opsForHash().delete(key, hashKeys);
    }

    /**
     * 列表操作 - 左侧插入
     * @param key 键
     * @param value 值
     * @return 列表长度
     */
    public Long lpush(String key, Object value) {
        return redisTemplate.opsForList().leftPush(key, value);
    }

    /**
     * 列表操作 - 右侧插入
     * @param key 键
     * @param value 值
     * @return 列表长度
     */
    public Long rpush(String key, Object value) {
        return redisTemplate.opsForList().rightPush(key, value);
    }

    /**
     * 列表操作 - 左侧弹出
     * @param key 键
     * @return 弹出的值
     */
    public Object lpop(String key) {
        return redisTemplate.opsForList().leftPop(key);
    }

    /**
     * 列表操作 - 右侧弹出
     * @param key 键
     * @return 弹出的值
     */
    public Object rpop(String key) {
        return redisTemplate.opsForList().rightPop(key);
    }

    /**
     * 列表操作 - 获取列表范围
     * @param key 键
     * @param start 起始索引
     * @param end 结束索引
     * @return 范围内的列表
     */
    public List<Object> lrange(String key, long start, long end) {
        return redisTemplate.opsForList().range(key, start, end);
    }

    /**
     * 集合操作 - 添加元素
     * @param key 键
     * @param values 值集合
     * @return 成功添加的数量
     */
    public Long sadd(String key, Object... values) {
        return redisTemplate.opsForSet().add(key, values);
    }

    /**
     * 集合操作 - 获取所有元素
     * @param key 键
     * @return 所有元素集合
     */
    public Set<Object> smembers(String key) {
        return redisTemplate.opsForSet().members(key);
    }

    /**
     * 集合操作 - 判断元素是否存在
     * @param key 键
     * @param value 值
     * @return 是否存在
     */
    public Boolean sismember(String key, Object value) {
        return redisTemplate.opsForSet().isMember(key, value);
    }

    /**
     * 有序集合操作 - 添加元素
     * @param key 键
     * @param score 分数
     * @param value 值
     * @return 是否添加成功
     */
    public Boolean zadd(String key, double score, Object value) {
        return redisTemplate.opsForZSet().add(key, value, score);
    }

    /**
     * 有序集合操作 - 获取排名范围
     * @param key 键
     * @param start 起始排名
     * @param end 结束排名
     * @return 范围内的元素集合
     */
    public Set<Object> zrange(String key, long start, long end) {
        return redisTemplate.opsForZSet().range(key, start, end);
    }

    /**
     * 有序集合操作 - 获取分数范围
     * @param key 键
     * @param min 最小分数
     * @param max 最大分数
     * @return 分数范围内的元素集合
     */
    public Set<Object> zrangeByScore(String key, double min, double max) {
        return redisTemplate.opsForZSet().rangeByScore(key, min, max);
    }

    /**
     * 获取匹配特定模式的所有键
     * @param pattern 键的模式
     * @return 匹配的键集合
     */
    public Set<String> keys(String pattern) {
        return redisTemplate.keys(pattern);
    }

    /**
     * 事务操作 - 执行事务
     * @param callback 事务回调
     * @return 事务执行结果
     */
    public List<Object> executeTransaction(RedisCallback<List<Object>> callback) {
        return redisTemplate.execute(callback);
    }

    /**
     * 管道操作 - 执行管道
     * 【优化】：RedisCallback参数应为RedisCallback<List<Object>>类型，
     * 实际上管道中不需要接收返回值。
     * 改需接受void参数类型均不适用，因此了可接受
     * RedisCallback<Void>，或者用简化的lambda表达式。
     * @return 管道执行结果
     */
    public Boolean setIfAbsent(String key, Object value, long timeout, TimeUnit unit) {
        return redisTemplate.opsForValue().setIfAbsent(key, value, timeout, unit);
    }

    public Long incrBy(String key, long delta) {
        return redisTemplate.opsForValue().increment(key, delta);
    }

    public Long incrBy(String key, long delta, long timeout, TimeUnit unit) {
        Long result = redisTemplate.opsForValue().increment(key, delta);
        if (result != null && result.equals(delta)) {
            redisTemplate.expire(key, timeout, unit);
        }
        return result;
    }

    public List<Object> executePipelined(RedisCallback<List<Object>> callback) {
        return redisTemplate.executePipelined(callback);
    }

}