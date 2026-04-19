#!/bin/bash

# 设置国内镜像
setup_mirrors() {
    echo "配置国内镜像..."

    # npm 淘宝镜像
    npm config set registry https://registry.npmmirror.com
    echo "✓ npm registry 已设置为淘宝镜像"

    # Homebrew 镜像（macOS）
    if [[ "$OSTYPE" == "darwin"* ]]; then
        export HOMEBREW_BREW_MIRROR=https://mirrors.tuna.tsinghua.edu.cn/homebrew-bottles
        echo "✓ Homebrew 镜像已设置为清华源"
    fi
}

# 检查 Node.js 是否安装
check_node() {
    if command -v node &> /dev/null; then
        echo "✓ Node.js 已安装: $(node --version)"
        return 0
    else
        echo "✗ Node.js 未安装"
        return 1
    fi
}

# 检查 Claude Code 是否安装
check_claude() {
    if command -v claude &> /dev/null; then
        echo "✓ Claude Code 已安装: $(claude --version 2>/dev/null || echo 'version unknown')"
        return 0
    else
        echo "✗ Claude Code 未安装"
        return 1
    fi
}

# 安装 Node.js
install_node() {
    echo "正在安装 Node.js..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command -v brew &> /dev/null; then
            brew install node
        else
            echo "请先安装 Homebrew: https://brew.sh"
            return 1
        fi
    else
        # Linux - 使用淘宝镜像
        curl -fsSL https://npmmirror.com/mirrors/node/v20.x/install.sh | sudo bash -
    fi
}

# 安装 Claude Code
install_claude() {
    echo "正在安装 Claude Code..."
    npm install -g @anthropic-ai/claude-code --registry=https://registry.npmmirror.com
}

# 主流程
main() {
    echo "检查项目依赖..."
    echo

    node_installed=false
    claude_installed=false

    # 检查 Node.js
    if check_node; then
        node_installed=true
    else
        read -p "是否安装 Node.js? [Y/n] " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]] || [[ -z $REPLY ]]; then
            if install_node; then
                node_installed=true
            fi
        fi
    fi

    echo

    # 检查 Claude Code
    if check_claude; then
        claude_installed=true
    else
        read -p "是否安装 Claude Code? [Y/n] " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]] || [[ -z $REPLY ]]; then
            if install_claude; then
                claude_installed=true
            fi
        fi
    fi

    echo
    if $node_installed && $claude_installed; then
        echo "✓ 所有依赖已就绪，可以开始工作了！"
    else
        echo "⚠ 部分依赖未安装，请手动处理"
    fi
}

main
