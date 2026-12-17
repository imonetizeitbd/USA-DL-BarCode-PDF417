#!/usr/bin/env bash
set -euo pipefail

# Hardcoded installation values (not read from environment variables)
readonly HARDCODED_REPO_URL="https://github.com/imonetizeitbd/USA-DL-BarCode-PDF417.git"
readonly HARDCODED_PROJECT_DIR="USA-DL-BarCode-PDF417"
readonly HARDCODED_PACKAGE_MANAGER="npm"
readonly HARDCODED_START_COMMAND="pm2 start npm --name pdf417-app -- start"

print_monir_banner() {
  local CYAN=""
  local BOLD=""
  local DIM=""
  local RESET=""

  if [[ -t 1 ]]; then
    CYAN=$'\033[1;36m'
    BOLD=$'\033[1;37m'
    DIM=$'\033[0;36m'
    RESET=$'\033[0m'
  fi

  printf '%s' "${CYAN}"
  local terminal_width="${COLUMNS:-80}"
  if (( terminal_width >= 128 )); then
    cat <<'EOF'
 ███╗   ███╗ ██████╗ ███╗   ██╗██╗██████╗     ██╗███╗   ███╗ ██████╗ ███╗   ██╗███████╗████████╗██╗███████╗███████╗██╗████████╗
 ████╗ ████║██╔═══██╗████╗  ██║██║██╔══██╗    ██║████╗ ████║██╔═══██╗████╗  ██║██╔════╝╚══██╔══╝██║╚══███╔╝██╔════╝██║╚══██╔══╝
 ██╔████╔██║██║   ██║██╔██╗ ██║██║██████╔╝    ██║██╔████╔██║██║   ██║██╔██╗ ██║█████╗     ██║   ██║  ███╔╝ █████╗  ██║   ██║
 ██║╚██╔╝██║██║   ██║██║╚██╗██║██║██╔══██╗    ██║██║╚██╔╝██║██║   ██║██║╚██╗██║██╔══╝     ██║   ██║ ███╔╝  ██╔══╝  ██║   ██║
 ██║ ╚═╝ ██║╚██████╔╝██║ ╚████║██║██║  ██║    ██║██║ ╚═╝ ██║╚██████╔╝██║ ╚████║███████╗   ██║   ██║███████╗███████╗██║   ██║
 ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝╚═╝  ╚═╝    ╚═╝╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚══════╝   ╚═╝   ╚═╝╚══════╝╚══════╝╚═╝   ╚═╝
EOF
  else
    cat <<'EOF'
 ███╗   ███╗ ██████╗ ███╗   ██╗██╗██████╗
 ████╗ ████║██╔═══██╗████╗  ██║██║██╔══██╗
 ██╔████╔██║██║   ██║██╔██╗ ██║██║██████╔╝
 ██║╚██╔╝██║██║   ██║██║╚██╗██║██║██╔══██╗
 ██║ ╚═╝ ██║╚██████╔╝██║ ╚████║██║██║  ██║
 ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝╚═╝  ╚═╝
 ██╗ ███╗   ███╗ ██████╗ ███╗   ██╗ ███████╗ ████████╗ ██╗ ███████╗ ███████╗
 ██║ ████╗ ████║ ██╔═══██╗ ████╗  ██║ ██╔════╝ ╚══██╔══╝ ██║ ╚══███╔╝ ██╔════╝
 ██║ ██╔████╔██║ ██║   ██║ ██╔██╗ ██║ █████╗    ██║ ██║  ███╔╝ █████╗
 ██║ ██║╚██╔╝██║ ██║   ██║ ██║╚██╗██║ ██╔══╝    ██║ ██║  ███╔╝ ██╔══╝
 ██║ ██║ ╚═╝ ██║ ╚██████╔╝ ██║ ╚████║ ███████╗   ██║ ██║ ███████╗ ███████╗
 ╚═╝ ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═══╝ ╚══════╝   ╚═╝ ╚═╝ ╚══════╝ ╚══════╝
██╗ ████████╗
██║ ╚══██╔══╝
██║   ██║
██║   ██║
██║   ██║
╚═╝   ╚═╝
EOF
  fi
  printf '%s' "${RESET}"

  printf '%s' "${BOLD}"
  cat <<'EOF'
┌────────────────────────────────────────────────────────────┐
│  Name       : Monir Hasan                                  │
│  Role       : Sales Manager & Affiliate Specialist         │
│  Brand      : iMonetizeIt                                  │
└────────────────────────────────────────────────────────────┘
EOF
  printf '%s' "${RESET}"

  printf '%s' "${DIM}"
  cat <<'EOF'
┌────────────────────────────────────────────────────────────┐
│  PROFILE / IDENTITY                                        │
├────────────────────────────────────────────────────────────┤
│  Role       : Sales Manager & Affiliate Specialist         │
│  Background : Paidaffs, Mobwolf                            │
│  Location   : Rajshahi Division, Bangladesh                │
│  Website    : https://monirimonetizeit.com                 │
└────────────────────────────────────────────────────────────┘
EOF
  printf '%s\n' "${RESET}"
}

run_hardcoded_install() {
  echo "Starting hardcoded installation for iMonetizeIt..."
  git clone "${HARDCODED_REPO_URL}" "${HARDCODED_PROJECT_DIR}"
  cd "${HARDCODED_PROJECT_DIR}"
  "${HARDCODED_PACKAGE_MANAGER}" install
  "${HARDCODED_PACKAGE_MANAGER}" run build
  eval "${HARDCODED_START_COMMAND}"
}

main() {
  case "${1:-}" in
    --banner-only)
      print_monir_banner
      ;;
    --help|-h)
      printf 'Usage: %s [--banner-only|--help]\n' "${0##*/}"
      ;;
    *)
      print_monir_banner
      run_hardcoded_install
      ;;
  esac
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  main "$@"
fi
