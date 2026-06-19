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

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 本地文件存储实现
 * <p>
 * 默认实现，当 file.storage.type=local 或未配置时启用。
 * 文件存储到本地磁盘，通过 urlPrefix 映射为访问URL。
 * </p>
 */
@Slf4j
@Service
@ConditionalOnProperty(prefix = "file.storage", name = "type", havingValue = "local", matchIfMissing = true)
public class LocalFileStorageServiceImpl implements FileStorageService {

    @Resource
    private FileStorageProperties fileStorageProperties;

    /**
     * 上传文件
     * <p>
     * 流程：校验 → 生成唯一文件名 → 按日期分目录 → 落盘 → 返回相对路径
     *
     * @param file      文件
     * @param directory 存储子目录
     * @return 文件相对路径
     */
    @Override
    public String uploadFile(MultipartFile file, String directory) {
        validateFile(file);

        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }

        String fileName = UUID.randomUUID().toString().replace("-", "") + extension;
        LocalDate now = LocalDate.now();
        String datePath = String.format("%d/%02d", now.getYear(), now.getMonthValue());
        String relativePath = directory + "/" + datePath + "/" + fileName;

        Path targetPath = resolveAbsolutePath(relativePath);
        try {
            Files.createDirectories(targetPath.getParent());
            file.transferTo(targetPath.toFile());
            log.info("[文件上传] 成功, 相对路径={}, 大小={}", relativePath, file.getSize());
            return relativePath;
        } catch (IOException e) {
            log.error("[文件上传] 失败, 相对路径={}", relativePath, e);
            throw new BusinessException(GlobalErrorCode.SYSTEM_ERROR, "文件上传失败");
        }
    }

    /**
     * 删除文件
     *
     * @param filePath 文件相对路径
     * @return 是否删除成功
     */
    @Override
    public boolean deleteFile(String filePath) {
        if (filePath == null || filePath.isBlank()) {
            return false;
        }
        try {
            Path targetPath = resolveAbsolutePath(filePath);
            boolean deleted = Files.deleteIfExists(targetPath);
            if (deleted) {
                log.info("[文件删除] 成功, 相对路径={}", filePath);
            } else {
                log.warn("[文件删除] 文件不存在, 相对路径={}", filePath);
            }
            return deleted;
        } catch (IOException e) {
            log.error("[文件删除] 失败, 相对路径={}", filePath, e);
            return false;
        }
    }

    /**
     * 获取文件访问URL
     *
     * @param filePath 文件相对路径
     * @return 文件访问URL
     */
    @Override
    public String getFileUrl(String filePath) {
        String urlPrefix = fileStorageProperties.getLocal().getUrlPrefix();
        if (urlPrefix.endsWith("/")) {
            urlPrefix = urlPrefix.substring(0, urlPrefix.length() - 1);
        }
        return urlPrefix + "/" + filePath;
    }

    /**
     * 校验文件格式和大小
     * <p>
     * 校验项：非空、扩展名白名单、大小上限
     *
     * @param file 文件
     */
    @Override
    public void validateFile(MultipartFile file) {
        ThrowUtils.throwIf(file == null || file.isEmpty(),
                GlobalErrorCode.PARAM_ERROR, "上传文件不能为空");

        // 校验扩展名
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

        // 校验大小
        long maxSize = fileStorageProperties.getMaxSize();
        ThrowUtils.throwIf(file.getSize() > maxSize,
                GlobalErrorCode.PARAM_ERROR, "文件大小超过限制，最大允许 " + (maxSize / 1024 / 1024) + "MB");
    }

    /**
     * 将相对路径解析为绝对路径
     * <p>
     * 若配置的 basePath 为相对路径，则以工程根目录（user.dir）为基准
     *
     * @param relativePath 文件相对路径
     * @return 绝对路径
     */
    private Path resolveAbsolutePath(String relativePath) {
        String basePath = fileStorageProperties.getLocal().getPath();
        Path baseDir = Paths.get(basePath).isAbsolute()
                ? Paths.get(basePath)
                : Paths.get(System.getProperty("user.dir"), basePath);
        return baseDir.resolve(relativePath).normalize();
    }
}
