package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.UserPageQuery;
import com.wxl.backend.model.vo.UserPageVO;
import org.apache.ibatis.annotations.Param;

/**
 * 用户 Mapper
 */
public interface UserMapper extends BaseMapper<User> {

    /**
     * 分页查询用户（关联院系、专业名称）
     */
    IPage<UserPageVO> selectUserPage(IPage<UserPageVO> page, @Param("query") UserPageQuery query);

    /**
     * 根据 ID 查询用户详情（含院系、专业名称）
     */
    UserPageVO selectUserWithDeptAndMajor(@Param("userId") Long userId);
}
