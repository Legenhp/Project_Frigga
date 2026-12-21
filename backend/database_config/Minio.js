
const Minio = require("minio");

// MinIO client configuration
const minioClient = new Minio.Client({
    endPoint: process.env.MINIO_ENDPOINT || "minio",
    port: Number(process.env.MINIO_PORT || 9000),
    useSSL: false,

    accessKey: process.env.MINIO_ACCESS_KEY,
    secretKey: process.env.MINIO_SECRET_KEY
});

const bucketName = process.env.MINIO_BUCKET || "frigga-files";

// Create the bucket if it does not already exist.
const initializeStorage = async () => {
    try {
        const bucketExists = await minioClient.bucketExists(bucketName);

        if (!bucketExists) {
            await minioClient.makeBucket(bucketName);
            console.log(`MinIO bucket '${bucketName}' created successfully`);
        } else {
            console.log(`MinIO bucket '${bucketName}' already exists`);
        }
    } catch (error) {
        console.error("MinIO initialization failed:", error.message);
        throw error;
    }
};

module.exports = {
    minioClient,
    bucketName,
    initializeStorage
};