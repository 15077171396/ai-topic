package com.wxl.backend.service;

import org.springframework.web.multipart.MultipartFile;

/**
 * 文件存储服务接口
 * <p>
 * 当前使用本地存储实现，未来可通过配置切换至腾讯云COS实现。
 * 业务层通过此接口调用，不直接依赖具体实现。
 * </p>
 */
public interface FileStorageService {

    /**
     * 上传文件
     *
     * @param file      文件
     * @param directory 存储子目录（如 document、taskbook）
     * @return 文件相对路径（如 document/2026/06/uuid.docx）
     */
    String uploadFile(MultipartFile file, String directory);

    /**
     * 删除文件
     *
     * @param filePath 文件相对路径
     * @return 是否删除成功
     */
    boolean deleteFile(String filePath);

    /**
     * 获取文件访问URL
     *
     * @param filePath 文件相对路径
     * @return 文件访问URL（如 /files/document/2026/06/uuid.docx）
     */
    String getFileUrl(String filePath);

    /**
     * 校验文件格式和大小
     *
     * @param file 文件
     */
    void validateFile(MultipartFile file);
}
