#!/usr/bin/env bash
# ============================================================
#  Ultra Agent — One-shot setup script
# ============================================================
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}"
echo "  ██╗   ██╗██╗  ████████╗██████╗  █████╗      █████╗  ██████╗ ███████╗███╗   ██╗████████╗"
echo "  ██║   ██║██║  ╚══██╔══╝██╔══██╗██╔══██╗    ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝"
echo "  ██║   ██║██║     ██║   ██████╔╝███████║    ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   "
echo "  ██║   ██║██║     ██║   ██╔══██╗██╔══██║    ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   "
echo "  ╚██████╔╝███████╗██║   ██║  ██║██║  ██║    ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   "
echo "   ╚═════╝ ╚══════╝╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   "
echo -e "${NC}"

echo -e "${GREEN}Setting up Ultra Agent...${NC}\n"

# Check Node.js
if ! command -v node &> /dev/null; then
  echo -e "${RED}Node.js is not installed. Please install Node.js 18+${NC}"
  exit 1
fi

NODE_VER=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 18 ]; then
  echo -e "${RED}Node.js 18+ required. Found: $(node --version)${NC}"
  exit 1
fi

echo -e "${GREEN}✓ Node.js $(node --version)${NC}"

# Create .env if not exists
if [ ! -f ".env.local" ]; then
  cp .env .env.local
  echo -e "${YELLOW}⚠  Created .env.local — please add your API keys!${NC}"
else
  echo -e "${GREEN}✓ .env.local exists${NC}"
fi

# Install dependencies
echo -e "\n${BLUE}Installing dependencies...${NC}"
cd backend && npm install --silent && cd ..
cd frontend && npm install --silent && cd ..
echo -e "${GREEN}✓ Dependencies installed${NC}"

# Create required directories
mkdir -p data uploads logs
echo -e "${GREEN}✓ Directories created${NC}"

echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  Ultra Agent is ready!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "  ${YELLOW}1.${NC} Edit ${BLUE}.env.local${NC} and add your API keys"
echo -e "  ${YELLOW}2.${NC} Run: ${BLUE}cd backend && npm run dev${NC}  (terminal 1)"
echo -e "  ${YELLOW}3.${NC} Run: ${BLUE}cd frontend && npm run dev${NC} (terminal 2)"
echo -e "  ${YELLOW}4.${NC} Open: ${BLUE}http://localhost:5173${NC}\n"
echo -e "  Or run both at once from root: ${BLUE}npm run dev${NC}\n"

echo -e "${YELLOW}Required (at least one LLM provider):${NC}"
echo -e "  ANTHROPIC_API_KEY  →  console.anthropic.com"
echo -e "  OPENAI_API_KEY     →  platform.openai.com"
echo -e "  GEMINI_API_KEY     →  aistudio.google.com"
echo -e ""
echo -e "${YELLOW}Optional (search & code execution):${NC}"
echo -e "  SERPER_API_KEY     →  serper.dev (web search)"
echo -e "  JUDGE0_API_KEY     →  rapidapi.com/judge0 (run code)"
echo ""
