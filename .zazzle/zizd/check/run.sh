# Validate the zspace (.zazzcat-com/zspace.json). The checker only reads, so they run on the read-only checkout.
set -eu
export HOME=/tmp PYTHONDONTWRITEBYTECODE=1
src=$(ls -d /zazzle/input/repos/*/family-calendar | head -1)
cd "$src"
python3 Meta/Agents/Zspace/check.py .zazzcat-com/zspace.json
echo "family-calendar: zspace valid"
