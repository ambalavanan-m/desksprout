import React from 'react';
import { AnimationState, AvatarConfig, DEFAULT_AVATAR_CONFIG, PetId, StickerPack } from '../../../shared/types';
import { SproutSvg } from '../SproutSvg';
import { StickerSvg } from '../StickerSvg';
import { BunnySvg } from './BunnySvg';
import { HumanAvatarSvg } from './HumanAvatarSvg';
import { KittySvg } from './KittySvg';
import { RobotSvg } from './RobotSvg';
import { CozyAccessorySvg } from '../CozyAccessorySvg';
import { CozyAccessory, SeasonalMood } from '../../../shared/types';

interface PetCharacterProps {
  petId: PetId;
  customPetDataUrl: string | null;
  animation: AnimationState;
  stickerPack: StickerPack;
  avatarConfig?: AvatarConfig;
  cozyAccessories?: CozyAccessory[];
  cozyAccessoryColors?: Partial<Record<CozyAccessory, string>>;
  seasonalMood?: SeasonalMood;
  reducedMotion?: boolean;
}

export const PetCharacter: React.FC<PetCharacterProps> = ({
  petId,
  customPetDataUrl,
  animation,
  stickerPack,
  avatarConfig = DEFAULT_AVATAR_CONFIG,
  cozyAccessories = [],
  cozyAccessoryColors = {},
  seasonalMood = 'off',
  reducedMotion = false,
}) => {
  const renderBody = () => {
    if (petId === 'custom' && customPetDataUrl) {
      return (
        <div className={`custom-pet-wrap state-${animation}`}>
          <img
            src={customPetDataUrl}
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
    if (petId === 'male') return <HumanAvatarSvg animation={animation} variant="male" config={avatarConfig} />;
    if (petId === 'female') return <HumanAvatarSvg animation={animation} variant="female" config={avatarConfig} />;
    return <SproutSvg animation={animation} />;
  };

  return (
    <div className="pet-character-wrap">
      {stickerPack !== 'none' && animation !== 'idle' && (
        <span className="pet-sticker-badge" aria-hidden="true">
          <StickerSvg pack={stickerPack} animation={animation} />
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
    </div>
  );
};
