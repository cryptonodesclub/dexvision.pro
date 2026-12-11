#!/usr/bin/env bash
# Publishes the tokeninfo realm on gno.land mainnet (gnoland-1), from the same
# account and at the same path as on Onyx. Run it from Git Bash, not
# PowerShell: PowerShell adds a carriage return to the password.
#
#   bash realm/deploy_mainnet.sh          # deploy, then show the status
#   bash realm/deploy_mainnet.sh status   # only show the status, signs nothing
#
# It signs one transaction, which gnokey simulates before broadcasting it. A
# package on mainnet starts "inert" and goes "live" once a package approver
# enables it. The storage deposit (4.42 GNOT for this code on Onyx) is charged
# then, not now, so leave at least MAX_DEPOSIT in the account until it is live.
set -euo pipefail

KEY=dexvision-onyx
ADDR=g1zascal5l8qyq6a3nsxgh3mms8s39t74yy0fchh
CHAIN=gnoland-1
RPC=https://rpc.gno.land:443
PKG="gno.land/r/$ADDR/tokeninfo/v1"
GAS=100000000         # the same code took 42M on Onyx
GAS_FEE=150000        # ugnot: 0.15 GNOT, above the minimum of 1 ugnot per 1000 gas
MAX_DEPOSIT=10000000  # ugnot: 10 GNOT at most
DIR="$(cd "$(dirname "$0")" && pwd)/tokeninfo"

export PATH="$PATH:$HOME/go/bin:/c/Users/$USERNAME/go/bin"

# Empty when the package was never submitted; stops the script if the node does not answer.
meta() {
  local out
  out=$(gnokey query vm/qpkgmeta_json -data "$PKG" -remote "$RPC" 2>&1) || true
  case "$out" in
    *'"status":"live"'* | *'"status":"inert"'*) sed -n 's/^data: //p' <<<"$out" ;;
    *'"status":'* | *"not available"* | *"not found"* | *"invalid package"*) ;;
    *) echo "Could not read the package status: $out" >&2; return 1 ;;
  esac
}

report() {
  case "$1" in
    *'"status":"live"'*) echo "LIVE: https://${PKG}" ;;
    *'"status":"inert"'*) echo "Submitted, waiting for approval. Check again with: bash realm/deploy_mainnet.sh status"; echo "$1" ;;
    *) echo "Not deployed yet: $PKG" ;;
  esac
}

now=$(meta)
if [ "${1:-}" = status ] || [ -n "$now" ]; then
  report "$now"
  exit 0
fi

balance=$(gnokey query "bank/balances/$ADDR" -remote "$RPC" | sed -nE 's/^data: "([0-9]+)ugnot.*/\1/p')
echo "Account: $ADDR"
echo "Balance: ${balance:-0} ugnot"
if [ "${balance:-0}" -lt $((GAS_FEE + MAX_DEPOSIT)) ]; then
  echo "Not enough GNOT: it needs $((GAS_FEE + MAX_DEPOSIT)) ugnot." >&2
  exit 1
fi
echo "Deploys: $DIR"
echo "     to: $PKG on $CHAIN"

read -rsp "Password for $KEY (Ctrl+C to stop): " PASS
echo
printf '%s\n' "$PASS" | gnokey maketx addpkg -pkgpath "$PKG" -pkgdir "$DIR" \
  -gas-fee "${GAS_FEE}ugnot" -gas-wanted "$GAS" -max-deposit "${MAX_DEPOSIT}ugnot" \
  -broadcast -chainid "$CHAIN" -remote "$RPC" -insecure-password-stdin "$KEY"

sleep 8
echo
report "$(meta)"
