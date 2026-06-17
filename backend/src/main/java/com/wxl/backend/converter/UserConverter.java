package com.wxl.backend.converter;

import com.wxl.backend.model.dto.UserSaveRequest;
import com.wxl.backend.model.dto.UserUpdateRequest;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.LoginUserVO;
import com.wxl.backend.model.vo.UserPageVO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 用户转换器
 */
@Mapper(componentModel = "spring")
public interface UserConverter {

    /**
     * 新增请求 -> 实体（密码字段单独处理，不在此映射）
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "lastLoginTime", ignore = true)
    @Mapping(target = "lastLoginIp", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    User toEntity(UserSaveRequest request);

    /**
     * 编辑请求 -> 实体（部分字段更新）
     */
    @Mapping(target = "username", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "lastLoginTime", ignore = true)
    @Mapping(target = "lastLoginIp", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(UserUpdateRequest request, @MappingTarget User user);

    /**
     * UserPageVO -> LoginUserVO（部分字段复用）
     */
    @Mapping(target = "roles", ignore = true)
    @Mapping(target = "permissions", ignore = true)
    LoginUserVO toLoginUserVO(UserPageVO vo);
}
