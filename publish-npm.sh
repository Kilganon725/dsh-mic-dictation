#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "==> 登录 npm（会提示输入用户名、密码和 OTP）"
npm login

echo "==> 发布到 npm"
npm publish --access public

echo "==> 完成 ✅"
