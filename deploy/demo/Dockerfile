# 演示镜像：在官方发布镜像上叠加首次启动播种逻辑与示例数据。
# 渡渡鸟按架构同步官方镜像。
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/t8y2/dbx:latest AS dbx-amd64
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/t8y2/dbx:latest-linuxarm64 AS dbx-arm64
FROM dbx-${TARGETARCH}

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY seed/connections.json /seed/connections.json
COPY seed/entrypoint.sh /seed/entrypoint.sh
RUN chmod +x /seed/entrypoint.sh

ENTRYPOINT ["/seed/entrypoint.sh"]
