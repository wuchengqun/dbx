# 演示镜像：在官方发布镜像上叠加首次启动播种逻辑与示例数据。
# 渡渡鸟按架构同步官方镜像。
ARG DEBIAN_MIRROR=https://mirrors.huaweicloud.com
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/t8y2/dbx:latest AS dbx-amd64
FROM swr.cn-north-4.myhuaweicloud.com/ddn-k8s/docker.io/t8y2/dbx:latest-linuxarm64 AS dbx-arm64
FROM dbx-${TARGETARCH}

ARG DEBIAN_MIRROR
RUN sed -Ei "s|^URIs: https?://deb\.debian\.org/|URIs: ${DEBIAN_MIRROR%/}/|" /etc/apt/sources.list.d/debian.sources \
    && apt-get -o Acquire::Retries=3 -o APT::Update::Error-Mode=any update \
    && apt-get -o Acquire::Retries=3 install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY seed/connections.json /seed/connections.json
COPY seed/entrypoint.sh /seed/entrypoint.sh
RUN chmod +x /seed/entrypoint.sh

ENTRYPOINT ["/seed/entrypoint.sh"]
