'use client';

import Image from 'next/image';
import { useState, useEffect, useLayoutEffect, useMemo, useRef, Fragment } from 'react';
import type { PreviewCard } from '@/types/previews';
import { ManaText } from '@/components/mana/mana-text';
import { SetIcon, type SetIconRarity } from '@/components/logo/set-icon';
import { buildMtgchImageUrl, buildScryfallImageUrl } from '@/lib/card-images';

// 解析卡名中的拼音注音，将 "字(pinyin)" 渲染为 ruby 注音
function PinyinName({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const regex = /([一-鿿])\(([a-zA-ZÀ-ÿ]+)\)/gu;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(
      <ruby key={match.index}>
        {match[1]}
        <rp>(</rp>
        <rt className="text-[0.6em] font-normal">{match[2]}</rt>
        <rp>)</rp>
      </ruby>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}

interface PreviewCardProps {
  card: PreviewCard;
  isEnglish: boolean;
  logoCode: string;
}

interface CardRef {
  setCode: string;
  number: string;
  zhs_name?: string;
  scryfallId?: string;
}

const ClassLevel = ({
  levelLabel,
  cost,
  colon,
  textLines,
  renderCardRef,
}: {
  levelLabel: string;
  cost: string;
  colon: string;
  textLines: string[];
  renderCardRef: (text: string, index: number) => React.ReactNode;
}) => {
  return (
    <div className="mt-1.5 border-t border-[--border] pt-1.5">
      <div className="mb-0.5 flex items-center justify-between">
        {cost ? (
          <span className="text-sm text-[--muted-foreground]">
            <ManaText text={cost} renderCardRef={renderCardRef} />{colon}
          </span>
        ) : <span />}
        <span className="text-sm font-medium text-[--muted-foreground]">
          {levelLabel}
        </span>
      </div>
      <div>
        {textLines.map((line, index) => (
          <Fragment key={index}>
            <ManaText text={line} renderCardRef={renderCardRef} />
            {index < textLines.length - 1 && <br />}
          </Fragment>
        ))}
      </div>
    </div>
  );
};

const StationAbility = ({
  level,
  textLines,
  pt,
  renderCardRef,
}: {
  level: string;
  textLines: string[];
  pt: string;
  renderCardRef: (text: string, index: number) => React.ReactNode;
}) => {
  return (
    <div className="mt-2 flex items-center border-t border-[--border] pt-2">
      <div className="mr-4 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-zinc-200/50 font-bold dark:bg-zinc-800/50">
        {level}
      </div>
      <div className="flex-grow">
        {textLines.map((line, index) => (
          <Fragment key={index}>
            <ManaText text={line} renderCardRef={renderCardRef} />
            {index < textLines.length - 1 && <br />}
          </Fragment>
        ))}
      </div>
      {pt && (
        <div className="ml-4 flex-shrink-0 rounded-md bg-zinc-200/50 px-3 py-1 font-semibold dark:bg-zinc-800/50">
          {pt}
        </div>
      )}
    </div>
  );
};

interface CardRefsSectionProps {
  title: string;
  cards: CardRef[];
  getCardDetailUrl: (setCode: string, number: string) => string;
  onMouseEnter: (card: CardRef) => void;
  onMouseLeave: () => void;
  onMouseMove: (e: React.MouseEvent) => void;
  isLoading?: boolean;
  excludeIndices?: Set<number>;
  enableCollapse?: boolean;
  collapseRows?: number;
}

const CardRefsSection = ({
  title,
  cards,
  getCardDetailUrl,
  onMouseEnter,
  onMouseLeave,
  onMouseMove,
  isLoading = false,
  excludeIndices,
  enableCollapse = false,
  collapseRows = 3,
}: CardRefsSectionProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [collapsedHeight, setCollapsedHeight] = useState<number | null>(null);

  const displayCards = useMemo(() => {
    if (!excludeIndices || excludeIndices.size === 0) {
      return cards;
    }
    return cards.filter((_, index) => !excludeIndices.has(index));
  }, [cards, excludeIndices]);

  useLayoutEffect(() => {
    if (!enableCollapse) {
      setIsOverflowing(false);
      setCollapsedHeight(null);
      return;
    }

    const container = listRef.current;
    if (!container) return;

    const measureRows = () => {
      const children = Array.from(container.children) as HTMLElement[];
      if (children.length === 0) {
        setIsOverflowing(false);
        setCollapsedHeight(null);
        return;
      }

      const rowMap = new Map<number, number>();
      children.forEach(child => {
        const top = Math.round(child.offsetTop);
        const bottom = child.offsetTop + child.offsetHeight;
        const existing = rowMap.get(top);
        rowMap.set(top, existing ? Math.max(existing, bottom) : bottom);
      });

      const rows = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
      if (rows.length > collapseRows) {
        const targetRow = rows[collapseRows - 1];
        setIsOverflowing(true);
        setCollapsedHeight(targetRow ? targetRow[1] : null);
      } else {
        setIsOverflowing(false);
        setCollapsedHeight(null);
      }
    };

    measureRows();
    window.addEventListener('resize', measureRows);
    return () => window.removeEventListener('resize', measureRows);
  }, [displayCards, enableCollapse, collapseRows]);

  useEffect(() => {
    if (!enableCollapse) {
      setIsExpanded(false);
    }
  }, [enableCollapse, displayCards]);

  if (displayCards.length === 0 && !isLoading) {
    return null;
  }

  const shouldCollapse = enableCollapse && isOverflowing && collapsedHeight !== null;
  const listStyle = shouldCollapse && !isExpanded ? { maxHeight: `${collapsedHeight}px` } : undefined;

  return (
    <div className="mt-4 pt-2 border-t border-[--border]">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="text-sm font-medium">{title}</div>
        <div className="flex items-center gap-2">
          {isLoading && (
            <div className="flex items-center gap-1 text-xs text-[--muted-foreground]">
              <span className="h-3 w-3 rounded-full border-2 border-[--primary] border-t-transparent animate-spin" />
              <span>加载中</span>
            </div>
          )}
          {enableCollapse && isOverflowing && (
            <button
              type="button"
              className="text-xs text-[--primary] hover:opacity-80 transition-opacity"
              onClick={() => setIsExpanded(prev => !prev)}
              aria-expanded={isExpanded}
            >
              {isExpanded ? '收起' : '展开'}
            </button>
          )}
        </div>
      </div>
      <div className="relative">
        {displayCards.length > 0 ? (
          <>
            <div
              ref={listRef}
              className={`flex flex-wrap gap-2 ${shouldCollapse && !isExpanded ? 'overflow-hidden' : ''} ${enableCollapse ? 'transition-[max-height] duration-200' : ''}`}
              style={listStyle}
            >
              {displayCards.map((card, index) => (
                <a
                  key={index}
                  href={getCardDetailUrl(card.setCode, card.number)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[--primary] hover:opacity-80 transition-opacity"
                  onMouseEnter={() => onMouseEnter(card)}
                  onMouseLeave={onMouseLeave}
                  onMouseMove={onMouseMove}
                >
                  {card.zhs_name || `${card.setCode}:${card.number}`}
                </a>
              ))}
            </div>
            {enableCollapse && isOverflowing && !isExpanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[--card] to-transparent" />
            )}
          </>
        ) : (
          <div className="text-sm text-[--muted-foreground]">正在获取卡牌信息...</div>
        )}
      </div>
    </div>
  );
};

export function PreviewCard({ card, isEnglish, logoCode }: PreviewCardProps) {
  const [spellbookCards, setSpellbookCards] = useState<CardRef[]>([]);
  const [relatedCards, setRelatedCards] = useState<CardRef[]>([]);
  const [isImageExpanded, setIsImageExpanded] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hoveredCard, setHoveredCard] = useState<CardRef | null>(null);
  const [renderedRelatedCardIndices, setRenderedRelatedCardIndices] = useState<Set<number>>(new Set());
  const [showBackface, setShowBackface] = useState(false);
  const [isSpellbookLoading, setIsSpellbookLoading] = useState(false);
  const [isRelatedLoading, setIsRelatedLoading] = useState(false);

  // 获取卡牌中文名的通用函数
  const fetchCardNames = async (cardRefs: string[]) => {
    if (!cardRefs.length) return [];

    try {
      // 构建搜索条件
      const query = cardRefs.map(ref => {
        const [setCode, number] = ref.split(':');
        return `(s=${setCode} number=${number})`;
      }).join(' or ');

      const response = await fetch(
        `https://mtgch.com/api/v1/result?q=${encodeURIComponent(query)}&page=1&page_size=100&unique=oracle_id&priority_chinese=true&view=1`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const results = data.items.map((result: {
        set: string;
        collector_number: string;
        display_name: string;
        display_name_zh: string;
        id: string;
      }) => ({
        setCode: result.set,
        number: result.collector_number,
        zhs_name: result.display_name_zh || result.display_name,
        scryfallId: result.id
      }));

      // 按照原始 cardRefs 的顺序进行重排容器，确保索引映射正确
      return cardRefs.map(ref => {
        const [refSet, refNum] = ref.split(':');
        const found = results.find((r: { setCode: string; number: string; zhs_name: string }) => 
          r.setCode.toLowerCase() === refSet.toLowerCase() && 
          r.number === refNum
        );
        return found || { setCode: refSet, number: refNum };
      });
    } catch (error) {
      console.error('Failed to fetch card names:', error);
      return cardRefs.map(ref => {
        const [setCode, number] = ref.split(':');
        return { setCode, number };
      });
    }
  };

  useEffect(() => {
    let isActive = true;

    if (card.spellbook && card.spellbook.length > 0) {
      setIsSpellbookLoading(true);
      setSpellbookCards([]);
      fetchCardNames(card.spellbook).then(cards => {
        if (!isActive) return;
        setSpellbookCards(cards);
        setIsSpellbookLoading(false);
      });
    } else {
      setSpellbookCards([]);
      setIsSpellbookLoading(false);
    }

    return () => {
      isActive = false;
    };
  }, [card.spellbook]);

  useEffect(() => {
    let isActive = true;

    if (card.related && card.related.length > 0) {
      setIsRelatedLoading(true);
      setRelatedCards([]);
      fetchCardNames(card.related).then(cards => {
        if (!isActive) return;
        setRelatedCards(cards);
        setIsRelatedLoading(false);
      });
    } else {
      setRelatedCards([]);
      setIsRelatedLoading(false);
    }

    return () => {
      isActive = false;
    };
  }, [card.related]);

  // 使用useEffect来处理相关卡牌引用的检测
  useEffect(() => {
    if (card.related && card.related.length > 0 && relatedCards.length > 0) {
      const newRenderedIndices = new Set<number>();
      const texts = [
        isEnglish ? card.text : card.zhs_text,
        isEnglish ? card.text2 : card.zhs_text2,
      ].filter((t): t is string => typeof t === 'string' && t.length > 0);

      // 检查文本中的所有行
      texts.forEach(text => {
        text.split('\n').forEach(line => {
          // 使用正则表达式匹配反引号中的卡牌引用
          const regex = /`([^`]+)`/g;
          let match;

          while ((match = regex.exec(line)) !== null) {
            const cardRefText = match[1];
            const cardRefMatch = cardRefText.match(/([^:]+):(\d+)/);

            if (cardRefMatch) {
              const cardIdx = parseInt(cardRefMatch[2], 10);
              if (relatedCards[cardIdx]) {
                newRenderedIndices.add(cardIdx);
              }
            }
          }
        });
      });

      setRenderedRelatedCardIndices(newRenderedIndices);
    }
  }, [card.related, card.text, card.zhs_text, card.text2, card.zhs_text2, relatedCards, isEnglish]);

  const renderCardRef = (text: string, index: number) => {
    // 检查是否是卡牌引用格式 卡名:索引
    const match = text.match(/([^:]+):(\d+)/);
    if (match) {
      const [, cardName, cardIndex] = match;
      const cardIdx = parseInt(cardIndex, 10);
      const refCard = relatedCards[cardIdx];
      
      if (refCard) {
        return (
          <a
            key={index}
            href={getCardDetailUrl(refCard.setCode, refCard.number)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[--primary] transition-opacity hover:opacity-80"
            onMouseEnter={() => handleMouseEnter(refCard)}
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
          >
            {cardName}
          </a>
        );
      }
    }
    return null;
  };

  const getRarityIcon = (rarity: string): SetIconRarity => {
    switch (rarity) {
      case 'mythic':
        return 'mythic';
      case 'rare':
        return 'rare';
      case 'uncommon':
        return 'uncommon';
      default:
        return 'common';
    }
  };

  // 处理文本，保持换行的同时渲染法术力符号，并识别风味文本（FLAVOR）
  const renderText = (text: string) => {
    // 拆分风味文本：按独立一行的 FLAVOR 进行分割
    const lines = text.split('\n');
    const flavorIndex = lines.findIndex(line => line.trim() === 'FLAVOR');
    const rulesText = flavorIndex >= 0 ? lines.slice(0, flavorIndex).join('\n') : text;
    const flavorLines = flavorIndex >= 0 ? lines.slice(flavorIndex + 1) : [];

    // 检测是否为 CLASS 卡牌
    const hasClass = /^CLASS /m.test(rulesText);
    if (hasClass) {
      return renderClassText(rulesText, flavorLines);
    }

    // 对规则叙述部分继续处理 STATION 分段
    const stationSplit = rulesText.split(/\n(?=STATION )/);
    const normalText = stationSplit[0];
    const stationTexts = stationSplit.slice(1);

    const normalTextElements = normalText.split('\n').map((line, index, array) => (
      <div key={index} className="inline-block w-full">
        <ManaText text={line} renderCardRef={renderCardRef} />
        {index < array.length - 1 && <br />}
      </div>
    ));

    const stationElements = stationTexts.map((stationText, index) => {
      const lines = stationText.split('\n');
      const level = lines[0].replace('STATION ', '');
      const textLines = lines.slice(1);
      let pt = '';

      if (textLines.length > 0) {
        const lastLine = textLines[textLines.length - 1];
        if (/^\d+\/\d+$/.test(lastLine)) {
          pt = textLines.pop()!;
        }
      }
      return (
        <StationAbility
          key={index}
          level={level}
          textLines={textLines}
          pt={pt}
          renderCardRef={renderCardRef}
        />
      );
    });

    const flavorElement = flavorLines.length > 0 ? (
      <div className="mt-2 pt-2 border-t border-[--border] text-[--muted-foreground] italic">
        {flavorLines.map((line, index) => (
          <Fragment key={`flavor-${index}`}>
            <ManaText text={line} renderCardRef={renderCardRef} />
            {index < flavorLines.length - 1 && <br />}
          </Fragment>
        ))}
      </div>
    ) : null;

    return (
      <>
        {normalTextElements}
        {stationElements}
        {flavorElement}
      </>
    );
  };

  // 处理 CLASS 卡牌的文本渲染
  const renderClassText = (rulesText: string, flavorLines: string[]) => {
    // 按 "CLASS " 前缀分段
    const classSplit = rulesText.split(/\n(?=CLASS )/);
    const baseText = classSplit[0];
    const classSections = classSplit.slice(1);

    // 解析 baseText 中的 Class 提示行（以括号包裹的行）和 Level 1 能力
    const baseLines = baseText.split('\n');
    const reminderLines: string[] = [];
    const level1Lines: string[] = [];
    let passedReminder = false;
    for (const line of baseLines) {
      if (!passedReminder && /^\(.*\)$/.test(line)) {
        reminderLines.push(line);
      } else {
        passedReminder = true;
        level1Lines.push(line);
      }
    }

    // 解析每个 CLASS 分段：提取升级费用、等级标签和效果文本
    const classLevels: { levelLabel: string; cost: string; colon: string; textLines: string[] }[] = [];
    for (const section of classSections) {
      const lines = section.split('\n');
      const headerLine = lines[0];
      const headerText = headerLine.replace(/^CLASS\s+/, '').trim();
      const headerMatch = headerText.match(/^(?:(.+?)([:：])\s*)?(.+)$/);

      if (headerMatch) {
        classLevels.push({
          cost: headerMatch[1]?.trim() ?? '',
          colon: headerMatch[2] ?? ':',
          levelLabel: headerMatch[3].trim(),
          textLines: lines.slice(1),
        });
      }
    }

    const flavorElement = flavorLines.length > 0 ? (
      <div className="mt-2 pt-2 border-t border-[--border] text-[--muted-foreground] italic">
        {flavorLines.map((line, index) => (
          <Fragment key={`flavor-${index}`}>
            <ManaText text={line} renderCardRef={renderCardRef} />
            {index < flavorLines.length - 1 && <br />}
          </Fragment>
        ))}
      </div>
    ) : null;

    return (
      <>
        {/* Level 1 区域：提示文本 + 等级 1 能力 */}
        <div>
          <div>
            {reminderLines.map((line, index) => (
              <div key={`r-${index}`} className="text-[--muted-foreground] italic">
                <ManaText text={line} renderCardRef={renderCardRef} />
              </div>
            ))}
            {level1Lines.map((line, index) => (
              <Fragment key={`l1-${index}`}>
                <ManaText text={line} renderCardRef={renderCardRef} />
                {index < level1Lines.length - 1 && <br />}
              </Fragment>
            ))}
          </div>
        </div>

        {/* Level 2/3 区域 */}
        {classLevels.map(({ levelLabel, cost, colon, textLines }) => (
          <ClassLevel
            key={levelLabel}
            levelLabel={levelLabel}
            cost={cost}
            colon={colon}
            textLines={textLines}
            renderCardRef={renderCardRef}
          />
        ))}

        {flavorElement}
      </>
    );
  };

  // 获取卡牌详情页面URL
  const getCardDetailUrl = (setCode: string, number: string): string => {
    // 如果卡牌号带有 a 或 b 后缀，使用基础卡牌号
    const baseNumber = /^(\d+)[ab]$/.test(number) ? number.slice(0, -1) : number;
    return `https://mtgch.com/card/${setCode.toUpperCase()}/${baseNumber}?utm_source=shiqidi`;
  };

  // 获取卡图URL
  const getCardImageUrl = (scryfallId?: string): string => {
    if (!scryfallId) {
      return '/image/back.png';
    }

    return buildMtgchImageUrl(scryfallId);
  };

  // 处理鼠标事件
  const handleMouseEnter = (card: CardRef) => {
    setHoveredCard(card);
    setTooltipVisible(true);
  };

  const handleMouseLeave = () => {
    setTooltipVisible(false);
    setHoveredCard(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // 获取视口尺寸
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // 卡片预览的尺寸
    const tooltipWidth = 300;
    const tooltipHeight = 420;
    const margin = 20;
    
    let x = e.clientX + margin;
    let y = e.clientY - tooltipHeight / 2;
    
    // 如果右侧空间不足
    if (x + tooltipWidth > viewportWidth - margin) {
      // 尝试显示在左侧
      x = e.clientX - tooltipWidth - margin;
    }
    
    // 如果左侧空间不足
    if (x < margin) {
      // 贴靠在左侧边界
      x = margin;
    }
    
    // 处理垂直方向
    // 确保不超出顶部
    if (y < margin) {
      y = margin;
    }
    
    // 确保不超出底部
    if (y + tooltipHeight > viewportHeight - margin) {
      y = viewportHeight - tooltipHeight - margin;
    }

    setMousePos({ x, y });
  };

  // 获取当前显示的卡牌数据
  const currentCard = showBackface && card.backface ? card.backface : card;

  return (
    <>
      <div className="bg-[--card] rounded-lg overflow-hidden border border-[--border] flex flex-col md:flex-row">
        <div className="px-4 md:p-0 pt-4 md:pt-0">
          <div 
            className="relative w-full md:w-[300px] aspect-[488/680] md:h-[420px] bg-black mx-auto max-w-[300px] cursor-pointer"
            onClick={() => setIsImageExpanded(true)}
          >
            <Image
              src={isEnglish ? currentCard.image_url_en : currentCard.image_url_zh}
              alt={isEnglish ? currentCard.name : currentCard.zhs_name}
              fill
              className="object-cover"
              unoptimized
            />
            {card.backface && (
              <button
                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-10 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowBackface(!showBackface);
                }}
              >
                <svg className="w-6 h-6" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
                  <path fill="currentColor" d="M884.3,357.6c116.8,117.7,151.7,277-362.2,320V496.4L243.2,763.8L522,1031.3V860.8C828.8,839.4,1244.9,604.5,884.3,357.6z" />
                  <path fill="currentColor" d="M557.8,288.2v138.4l230.8-213.4L557.8,0v142.8c-309.2,15.6-792.1,253.6-426.5,503.8C13.6,527.9,30,330.1,557.8,288.2z" />
                </svg>
              </button>
            )}
          </div>
        </div>
        
        {/* 卡牌大图模态框 */}
        {isImageExpanded && (
          <div 
            className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
            onClick={() => setIsImageExpanded(false)}
          >
            <div 
              className="relative bg-black rounded-lg overflow-hidden" 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative" style={{ width: 'min(85vw, 85vh * 488/680)', height: 'min(85vh, 85vw * 680/488)' }}>
                <Image
                  src={isEnglish ? currentCard.image_url_en : currentCard.image_url_zh}
                  alt={isEnglish ? currentCard.name : currentCard.zhs_name}
                  fill
                  className="object-contain"
                  unoptimized
                  sizes="85vw"
                />
              </div>
              <div className="absolute top-2 right-2 flex gap-2">
                {card.backface && (
                  <button
                    className="w-10 h-10 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                    onClick={() => setShowBackface(!showBackface)}
                  >
                    <svg className="w-6 h-6" focusable="false" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
                      <path fill="currentColor" d="M884.3,357.6c116.8,117.7,151.7,277-362.2,320V496.4L243.2,763.8L522,1031.3V860.8C828.8,839.4,1244.9,604.5,884.3,357.6z" />
                      <path fill="currentColor" d="M557.8,288.2v138.4l230.8-213.4L557.8,0v142.8c-309.2,15.6-792.1,253.6-426.5,503.8C13.6,527.9,30,330.1,557.8,288.2z" />
                    </svg>
                  </button>
                )}
                <button
                  className="w-8 h-8 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80"
                  onClick={() => setIsImageExpanded(false)}
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 flex-1 flex flex-col min-w-0">
          {/* 卡牌内容 */}
          <div>
            <div className="flex items-start gap-4">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <div className="font-medium break-words leading-none pt-0.5">
                  {currentCard.zhs_name === currentCard.name ? (
                    <h3><PinyinName text={currentCard.name} /></h3>
                  ) : isEnglish ? (
                    <>
                      <h3>{currentCard.name}</h3>
                      <div className="text-xs font-light text-[--muted-foreground] mt-1"><PinyinName text={currentCard.zhs_name} /></div>
                    </>
                  ) : (
                    <>
                      <h3><PinyinName text={currentCard.zhs_name} /></h3>
                      <div className="text-xs font-light text-[--muted-foreground] mt-1">{currentCard.name}</div>
                    </>
                  )}
                </div>
              </div>
              <div className="flex-shrink-0">
                <ManaText text={currentCard.mana_cost} />
              </div>
            </div>

            <div className="mt-1 divide-y divide-[--border]">
              <div className="text-sm flex items-center justify-between">
                <ManaText text={isEnglish ? currentCard.type : currentCard.zhs_type} />
                <SetIcon set={logoCode} rarity={getRarityIcon(currentCard.rarity)} size="3x" className="ss-fw" />
              </div>
              <div className="text-sm whitespace-pre-wrap pt-1 leading-normal">
                {renderText(isEnglish ? currentCard.text : currentCard.zhs_text)}
              </div>
            </div>
          </div>

          {/* 卡牌第二部分 */}
          {currentCard.name2 && (
            <div className="mt-2 pt-2 border-t-2 border-[--border]">
              <div className="flex items-start gap-4">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <div className="font-medium break-words leading-none pt-0.5">
                    {currentCard.zhs_name2 === currentCard.name2 ? (
                      <h3><PinyinName text={currentCard.name2} /></h3>
                    ) : isEnglish ? (
                      <>
                        <h3>{currentCard.name2}</h3>
                        <div className="text-xs font-light text-[--muted-foreground] mt-1"><PinyinName text={currentCard.zhs_name2 || ''} /></div>
                      </>
                    ) : (
                      <>
                        <h3><PinyinName text={currentCard.zhs_name2 || ''} /></h3>
                        <div className="text-xs font-light text-[--muted-foreground] mt-1">{currentCard.name2}</div>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <ManaText text={currentCard.mana_cost2 || ''} />
                </div>
              </div>

              <div className="mt-1 divide-y divide-[--border]">
                <div className="text-sm flex items-center justify-between">
                  <ManaText text={isEnglish ? (currentCard.type2 || '') : (currentCard.zhs_type2 || '')} />
                  <SetIcon set={logoCode} size="3x" className="ss-fw invisible" />
                </div>
                <div className="text-sm whitespace-pre-wrap pt-1 leading-normal">
                  {renderText(isEnglish ? (currentCard.text2 || '') : (currentCard.zhs_text2 || ''))}
                </div>
              </div>
            </div>
          )}

          <div className="mt-auto">
            {currentCard.spellbook && currentCard.spellbook.length > 0 && (
              <CardRefsSection
                title="法术书"
                cards={spellbookCards}
                getCardDetailUrl={getCardDetailUrl}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onMouseMove={handleMouseMove}
                isLoading={isSpellbookLoading}
                enableCollapse
              />
            )}
            {currentCard.spellbook && currentCard.spellbook.length === 0 && (
              <div className="mt-4 pt-2 border-t border-[--border]">
                <div className="text-sm font-medium mb-2">法术书</div>
                <div className="text-sm text-[--muted-foreground]">暂未公布</div>
              </div>
            )}
            {currentCard.related && currentCard.related.length > 0 && (
              <CardRefsSection
                title="相关卡牌"
                cards={relatedCards}
                getCardDetailUrl={getCardDetailUrl}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onMouseMove={handleMouseMove}
                isLoading={isRelatedLoading}
                excludeIndices={renderedRelatedCardIndices}
                enableCollapse
              />
            )}

            <div className="flex items-center justify-between gap-1 mt-4 pt-2 border-t border-[--border]">
              <div className="text-xs text-[--muted-foreground] flex items-center gap-1">
                <i className="ms ms-artist-nib ms-fw" />
                <span>{currentCard.artist}</span>
              </div>
              {currentCard.pow_tough && (
                <div className="text-sm font-medium">
                  {currentCard.pow_tough}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 卡牌悬浮提示 */}
      {tooltipVisible && hoveredCard && (
        <div 
          className="fixed z-50 pointer-events-none"
          style={{
            left: mousePos.x,
            top: mousePos.y,
          }}
        >
          <div className="relative bg-[--card] rounded-lg overflow-hidden shadow-xl border border-[--border]">
            <div className="w-[300px] aspect-[488/680]">
              <Image
                src={getCardImageUrl(hoveredCard.scryfallId)}
                alt={hoveredCard.zhs_name || `${hoveredCard.setCode}:${hoveredCard.number}`}
                fill
                className="object-contain"
                unoptimized
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  if (!img.src.includes('scryfall.io')) {
                    img.src = hoveredCard.scryfallId
                      ? buildScryfallImageUrl(hoveredCard.scryfallId, 'display')
                      : '/image/back.png';
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
} 
