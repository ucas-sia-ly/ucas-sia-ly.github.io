# 本地修改与预览

日常流程是：**启动预览 → 修改内容或样式 → 浏览器确认 → 满意后再发布**。
本地服务只监听本机，不会提交、推送或部署到 GitHub。

## 一条命令看效果

在仓库目录打开终端：

```bash
./preview.sh
```

浏览器打开 **http://127.0.0.1:4000**，保持终端运行。
第一次会自动下载 Ruby 镜像并安装项目 Gemfile 中的依赖；以后复用 Docker 缓存。
你只需要安装并启动 Docker，不需要在宿主机安装 Ruby、Jekyll 或 Docker Compose。
Linux 上当前用户需要有运行 Docker 的权限。

保存 `_data/home.yml`、`_publications/`、`_pages/`、模板、CSS 或图片后，Jekyll 自动重建，已打开的页面通过 LiveReload 自动刷新。
如果保存后没有检测到改动，先停止预览，再使用 `./preview.sh --poll`。
修改 `_config.yml` 或 `_config_local.yml` 后需要重启预览；改 `Gemfile` 或 `Dockerfile` 后也重启，镜像会自动重新构建。

停止：在运行窗口按 **Ctrl+C**；或另开终端运行：

```bash
./preview.sh --stop
```

如提示端口占用，先停止其他使用 4000 / 35729 端口的预览。
可用 `./preview.sh --help` 查看命令说明。

## 平时改哪里

| 想改的内容 | 文件 | 说明 |
| --- | --- | --- |
| 姓名、首屏副标题、简介、研究方向 | `_data/home.yml` | 有中文注释，不需要改 HTML 布局 |
| 新闻 | `_data/home.yml` 中的 `news` | 复制一个完整条目，新消息放在前面 |
| 教育经历 | `_data/home.yml` 中的 `education` | 复制完整条目，日期中的 Present 表示当前经历 |
| 头像、侧栏姓名、邮箱、社交链接 | `_config.yml` 的 `author` | 头像文件放 `images/`，改完配置后重启预览 |
| 添加或修改论文 | `_publications/*.md` | 复制已有文件，替换标题、作者、日期、摘要和 `permalink`；每篇链接应唯一 |
| 论文示意图 | `images/` + 论文的 `teaser` | `teaser` 只填文件名，保持大小写一致 |
| 主色、字号、间距、手机布局 | `assets/css/custom-styles.css` | 顶部 `:root` 定义了配色 |
| 论文卡片外观 | `assets/css/publication-cards.css` | 与全站样式分开维护 |
| 导航标题与顺序 | `_data/navigation.yml` | 保持锚点与页面 section 的 ID 一致 |
| 首页结构 | `_pages/about.md` | 一般只需编辑数据，无需改此模板 |

YAML 用空格缩进，不要用 Tab。写带冒号或引号的文字时按文件里的示例加引号。
`description_html` 和 `content_html` 可写少量 HTML，其余普通字段直接填写文字。
不要编辑 `local/_site/`，它会在每次重建时被覆盖。

## 论文图片链接

左侧论文图片与右侧标题均跳转到同一篇论文详情页，不再打开图片放大预览。
图片路径由论文的 `teaser` 指定，跳转地址由该论文的 `permalink` / Jekyll 页面 URL 决定。

## 为什么不会影响 github.io

- `_config.yml` 保留正式地址 `https://ucas-sia-ly.github.io`。
- 预览命令才叠加 `_config_local.yml`，把页面链接改成本地地址，并输出到 `local/_site/`。
- `local/` 被 Git 忽略，也被 Jekyll 正式构建排除。预览脚本、Docker 文件和此说明同样不会进入正式网站输出。
- Docker 容器内安装依赖，宿主机不用修改 Ruby 环境；容器以当前用户身份写预览文件。
- 预览命令没有 `git add`、`git commit`、`git push` 或任何发布步骤。
- GitHub Pages 正常构建仍只读 `_config.yml`，使用原有的 Jekyll/Liquid/CSS 文件；没有添加发布工作流或更改 GitHub 仓库设置。

## 建议的 Git 工作方式

本次已经创建本地 **`design/homepage`** 分支，之前的主页改动都保留在工作区，没有提交或推送。
可以一直在此分支修改、预览。**创建分支或保存文件本身不会更新线上网站。**

准备发布时：

1. 用 `git diff` 检查改动，在本地预览电脑端与手机尺寸。
2. 确认仓库 **Settings → Pages → Build and deployment** 中实际使用的发布源。
3. 提交确认后的源文件，将设计分支合并到实际发布分支（或创建 PR），然后由你主动推送。
4. 等 GitHub Pages 构建完成后查看正式网址。

本工具不会替你推送。仓库当前使用的发布源需要在 GitHub 中确认，不能仅凭本地分支名判断。
如果你不希望开发阶段出现在远端，就先保持所有实验仅在本地；合并/推送发布源才是更新线上的步骤。

## 可选的启动方式

安装了 Docker Compose 时也可运行（不要与 `./preview.sh` 同时占用端口）：

```bash
LOCAL_UID=$(id -u) LOCAL_GID=$(id -g) docker compose up --build
# Ctrl+C 后，用 docker compose down 清理容器。
```

已有可用的 Ruby/Bundler 开发环境时，可直接运行：

```bash
bundle install
JEKYLL_ENV=local bundle exec jekyll serve --config _config.yml,_config_local.yml --livereload
```

此方式需要宿主机具备 Ruby 开发头文件和编译工具；当前推荐使用上面的一键 Docker 预览。

实现依据：[Jekyll 配置与本地服务选项](https://jekyllrb.com/docs/configuration/options/)。
