import React from 'react';
import {
  AnimationState,
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  PetId,
  StickerPack,
  StickerPosition,
} from '../../../shared/types';
import { SproutSvg } from '../SproutSvg';
import { StickerSvg } from '../StickerSvg';
import { BunnySvg } from './BunnySvg';
import { CactusSvg } from './CactusSvg';
import { FoxSvg } from './FoxSvg';
import { FrogSvg } from './FrogSvg';
import { GhostSvg } from './GhostSvg';
import { HumanAvatarSvg } from './HumanAvatarSvg';
import { KittySvg } from './KittySvg';
import { OwletSvg } from './OwletSvg';
import { PandaSvg } from './PandaSvg';
import { RobotSvg } from './RobotSvg';
import { CozyAccessorySvg } from '../CozyAccessorySvg';
import { IdleAnimationSvg } from '../IdleAnimationSvg';
import { ExpressionSvg } from '../ExpressionSvg';
import { CozyAccessory, SeasonalMood } from '../../../shared/types';

interface PetCharacterProps {
  petId: PetId;
  customPetDataUrl: string | null;
  customPetDataUrls?: Partial<Record<AnimationState, string>>;
  animation: AnimationState;
  stickerPack: StickerPack;
  stickerPosition?: StickerPosition;
  stickerSize?: number;
  avatarConfig?: AvatarConfig;
  cozyAccessories?: CozyAccessory[];
  cozyAccessoryColors?: Partial<Record<CozyAccessory, string>>;
  seasonalMood?: SeasonalMood;
  reducedMotion?: boolean;
}

export const PetCharacter: React.FC<PetCharacterProps> = ({
  petId,
  customPetDataUrl,
  customPetDataUrls,
  animation,
  stickerPack,
  stickerPosition = 'top-right',
  stickerSize = 26,
  avatarConfig = DEFAULT_AVATAR_CONFIG,
  cozyAccessories = [],
  cozyAccessoryColors = {},
  seasonalMood = 'off',
  reducedMotion = false,
}) => {
  const renderBody = () => {
    const stateDataUrl = customPetDataUrls?.[animation] ?? customPetDataUrls?.idle ?? customPetDataUrl;
    if (petId === 'custom' && stateDataUrl) {
      return (
        <div className={`custom-pet-wrap state-${animation}`}>
          <img
            src={stateDataUrl}
            alt="Custom desktop pet"
            className="custom-pet-img sprout-character"
            draggable={false}
          />
        </div>
      );
    }
    if (petId === 'kitty') return <KittySvg animation={animation} />;
    if (petId === 'bunny') return <BunnySvg animation={animation} />;
    if (petId === 'robot') return <RobotSvg animation={animation} />;
    if (petId === 'fox') return <FoxSvg animation={animation} />;
    if (petId === 'frog') return <FrogSvg animation={animation} />;
    if (petId === 'panda') return <PandaSvg animation={animation} />;
    if (petId === 'ghost') return <GhostSvg animation={animation} />;
    if (petId === 'owlet') return <OwletSvg animation={animation} />;
    if (petId === 'cactus') return <CactusSvg animation={animation} />;
    if (petId === 'male') return <HumanAvatarSvg animation={animation} variant="male" config={avatarConfig} />;
    if (petId === 'female') return <HumanAvatarSvg animation={animation} variant="female" config={avatarConfig} />;
    return <SproutSvg animation={animation} />;
  };

  return (
    <div
      className={`pet-character-wrap pet-kind-${petId} state-${animation} ${reducedMotion ? 'reduced-motion' : ''}`}
      style={{ '--pet-blink-duration': `${4.8 + (petId.length % 5) * 0.55}s` } as React.CSSProperties}
    >
      <svg className="pet-ground-shadow" viewBox="0 0 100 18" aria-hidden="true">
        <ellipse cx="50" cy="9" rx="43" ry="7" fill="rgba(16, 28, 18, 0.2)" />
      </svg>
      {stickerPack !== 'none' && animation !== 'idle' && (
        <span className={`pet-sticker-badge sticker-position-${stickerPosition}`} aria-hidden="true">
          <StickerSvg pack={stickerPack} animation={animation} size={stickerSize} />
        </span>
      )}
      {renderBody()}
      <CozyAccessorySvg
        petId={petId}
        accessories={cozyAccessories}
        accessoryColors={cozyAccessoryColors}
        seasonalMood={seasonalMood}
        animation={animation}
        reducedMotion={reducedMotion}
      />
      <IdleAnimationSvg petId={petId} animation={animation} reducedMotion={reducedMotion} />
      <ExpressionSvg petId={petId} animation={animation} reducedMotion={reducedMotion} />
    </div>
  );
};
