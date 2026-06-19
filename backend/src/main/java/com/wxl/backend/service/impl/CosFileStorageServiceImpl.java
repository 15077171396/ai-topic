package com.wxl.backend.service.impl;

import com.wxl.backend.config.file.FileStorageProperties;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.service.FileStorageService;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 腾讯云COS文件存储实现（占位）
 * <p>
 * 当前为占位实现，当 file.storage.type=cos 时启用。
 * 启用后所有写操作将抛出异常，提示尚未配置。
 * TODO: 未来接入腾讯云COS时实现
 * </p>
 */
@Slf4j
@Service
@ConditionalOnProperty(prefix = "file.storage", name = "type", havingValue = "cos")
public class CosFileStorageServiceImpl implements FileStorageService {

    @Resource
    private FileStorageProperties fileStorageProperties;

    @Override
    public String uploadFile(MultipartFile file, String directory) {
        log.warn("[文件上传] COS存储尚未配置，请使用本地存储（file.storage.type=local）");
        throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR,
                "COS存储尚未配置，请使用本地存储（file.storage.type=local）");
    }

    @Override
    public boolean deleteFile(String filePath) {
        log.warn("[文件删除] COS存储尚未配置，请使用本地存储（file.storage.type=local）");
        throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR,
                "COS存储尚未配置，请使用本地存储（file.storage.type=local）");
    }

    @Override
    public String getFileUrl(String filePath) {
        log.warn("[文件URL] COS存储尚未配置，请使用本地存储（file.storage.type=local）");
        throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR,
                "COS存储尚未配置，请使用本地存储（file.storage.type=local）");
    }

    /**
     * 校验文件格式和大小
     * <p>
     * 校验逻辑与本地实现一致，COS存储同样需要前置校验
     *
     * @param file 文件
     */
    @Override
    public void validateFile(MultipartFile file) {
        ThrowUtils.throwIf(file == null || file.isEmpty(),
                GlobalErrorCode.PARAM_ERROR, "上传文件不能为空");

        String originalFilename = file.getOriginalFilename();
        ThrowUtils.throwIf(originalFilename == null || originalFilename.isBlank(),
                GlobalErrorCode.PARAM_ERROR, "文件名不能为空");

        String extension = "";
        if (originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf(".") + 1)
                    .toLowerCase(Locale.ROOT);
        }
        Set<String> allowedExtensions = Arrays.stream(
                        fileStorageProperties.getAllowedTypes().split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(s -> s.toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());
        ThrowUtils.throwIf(extension.isEmpty() || !allowedExtensions.contains(extension),
                GlobalErrorCode.PARAM_ERROR, "不支持的文件类型，仅允许：" + fileStorageProperties.getAllowedTypes());

        long maxSize = fileStorageProperties.getMaxSize();
        ThrowUtils.throwIf(file.getSize() > maxSize,
                GlobalErrorCode.PARAM_ERROR, "文件大小超过限制，最大允许 " + (maxSize / 1024 / 1024) + "MB");
    }
}
