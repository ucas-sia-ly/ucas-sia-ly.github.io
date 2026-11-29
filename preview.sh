#!/usr/bin/env bash
# Local preview only: this script never commits, pushes or deploys anything.
set -euo pipefail

preview_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
preview_image="yang-luo-homepage-preview:local"
preview_id="$(printf '%s' "$preview_root" | cksum | awk '{print $1}')"
preview_container="yang-luo-preview-${preview_id}"
preview_action="start"
preview_poll=false

for preview_arg in "$@"; do
  case "$preview_arg" in
    --stop) preview_action="stop" ;;
    --poll) preview_poll=true ;;
    -h|--help)
      cat <<'HELP'
用法：
  ./preview.sh          启动本地预览（首次自动构建 Docker 镜像）
  ./preview.sh --poll   用轮询检测改动（文件保存后没有刷新时使用）
  ./preview.sh --stop   从另一个终端停止此仓库的预览

浏览器打开：http://127.0.0.1:4000
保存简介、新闻、教育、论文或 CSS 后自动刷新；配置改动后请重启。
在运行窗口按 Ctrl+C 停止。脚本不执行 Git 提交、推送或发布。
HELP
      exit 0 ;;
    *) printf '未知参数：%s（使用 --help 查看用法）\n' "$preview_arg" >&2; exit 2 ;;
  esac
done

if ! command -v docker >/dev/null 2>&1; then
  printf '需要先安装并启动 Docker Engine / Docker Desktop。无需安装 Ruby 或 Docker Compose。\n' >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  printf '无法连接 Docker。请启动 Docker，并确认当前用户有权限运行 docker。\n' >&2
  exit 1
fi

if [[ "$preview_action" == "stop" ]]; then
  if [[ "$(docker ps -q --filter status=running --filter "name=^/${preview_container}$")" != "" ]]; then
    docker stop "$preview_container" >/dev/null
    printf '本地预览已停止。\n'
  else
    printf '此仓库当前没有运行中的预览。\n'
  fi
  exit 0
fi

if [[ "$(docker ps -q --filter status=running --filter "name=^/${preview_container}$")" != "" ]]; then
  printf '此仓库的预览已在运行：http://127.0.0.1:4000\n使用 ./preview.sh --stop 停止。\n'
  exit 0
fi

cd "$preview_root"
mkdir -p local
printf '准备预览环境（首次需要下载依赖，之后使用缓存）……\n'
docker build --tag "$preview_image" .
printf '\n预览地址：http://127.0.0.1:4000\n保存文件后自动重建和刷新。按 Ctrl+C 停止。\n\n'

preview_command=(bundle exec jekyll serve --config _config.yml,_config_local.yml
  --host 0.0.0.0 --livereload --livereload-port 35729)
if [[ "$preview_poll" == true ]]; then
  preview_command+=(--force_polling)
fi

# Publish only on loopback; dependencies and lockfile remain inside the image.
exec docker run --rm --init --name "$preview_container" \
  --user "$(id -u):$(id -g)" \
  --publish 127.0.0.1:4000:4000 \
  --publish 127.0.0.1:35729:35729 \
  --mount "type=bind,source=${preview_root},target=/site" \
  "$preview_image" "${preview_command[@]}"
