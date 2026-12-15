@AGENTS.md

## 第二台开发机：Windows PC

`windows-pc`（ZeroTier 10.111.127.237，Win11，主机名 邓湘雷-WIN）上有一份同构检出 `D:\home`，
分支 `dev`，与 Mac 走同一个 GitHub 仓。两边是**各自独立的检出**，不是共享目录——

- 跨机同步先本地提交，经本次授权再推送。
- 本机 `core.autocrlf=false`，两边换行按原样，不要在 Windows 上开 autocrlf。
- Windows 没有 MySQL / Redis / MinIO，开发环境走 SQLite（`apps/blog-api/database.dev.db`），
  Redis 连不上是预期内的，不是故障。
- Windows 上 `npm test` 走的是 `tfa-shield` 宿主盾，整棵进程树限额 2400MB（2026-10-28 从默认 1500
  提上来：本仓 blog-api 的 jest 与 homepage 的 vitest 同时跑时到 1638MB，1500 会误杀）。
  改了上限就去跑一遍 `pnpm test`，别只看盾没报错。
- Windows 上 RESTRICTED 权限的 sshd 会话读 stdin 会卡、`cmd /c ... &` 的 `%errorlevel%` 不可靠，
  自动化脚本请用 `powershell -File xxx.ps1` 并把结果写文件再取回，不要靠单行 `-Command`。
