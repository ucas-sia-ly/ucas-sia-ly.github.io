# Yang Luo (罗阳) - 个人学术主页

这是我的个人学术网站，基于 [AcademicPages](https://github.com/academicpages/academicpages.github.io) 模板构建。

## 网站地址

🌐 **https://ucas-sia-ly.github.io**

## 关于我

- **姓名**：罗阳 (Yang Luo)
- **身份**：硕士研究生
- **单位**：中国科学院沈阳自动化研究所 机器人学国家重点实验室
- **学校**：中国科学院大学 (UCAS)
- **研究方向**：机器人控制

## 本地修改与预览

```bash
./preview.sh
```

浏览器打开 **http://127.0.0.1:4000**。保存内容或 CSS 后自动重建、刷新，按 **Ctrl+C** 停止。
首次需要 Docker 下载并构建环境；之后复用缓存。无需宿主机 Ruby 或 Docker Compose。

- 日常内容集中在 **`_data/home.yml`**，修改简介、新闻和教育经历即可。
- 本地单独使用 **`_config_local.yml`**，预览输出位于被忽略的 `local/_site/`。
- 预览脚本不提交、不推送、不发布；正式 `github.io` 地址保持原配置。
- 配置文件修改后需重启预览；保存后没刷新时使用 `./preview.sh --poll`。

完整编辑入口、停止方法与发布流程见 **[本地编辑指南](docs/EDITING.md)**。

## 目录结构

```
_config.yml      # 正式网站配置与侧栏资料
_config_local.yml # 只在本地预览时叠加
_data/home.yml   # 首页内容（简介、新闻、教育）
preview.sh       # 一键启动/停止本地预览
_pages/          # 页面文件
_publications/   # 论文内容
_includes/       # 页面组件
_layouts/        # 布局模板
_sass/           # 样式文件
assets/          # 静态资源
images/          # 图片资源
```

## 联系方式

- 📧 Email: luoyang253@mails.ucas.ac.cn
- 🐙 GitHub: [ucas-sia-ly](https://github.com/ucas-sia-ly)
- 🔗 Gitee: [ucas-sia-ly](https://gitee.com/ucas-sia-ly)
- 📝 博客园: [ucas-sia-ly](https://www.cnblogs.com/ucas-sia-ly)
