import { PlayerPassport, Stamp, StampData } from '../passport';

describe('Passport Types', () => {
  it('should create valid StampData', () => {
    const stampData: StampData = {
      game_id: 'test-game',
      achievement_type: 'level_reached',
      value: '10',
      timestamp: Date.now(),
    };

    expect(stampData.game_id).toBe('test-game');
    expect(stampData.achievement_type).toBe('level_reached');
    expect(stampData.value).toBe('10');
    expect(typeof stampData.timestamp).toBe('number');
  });

  it('should create valid Stamp', () => {
    const stamp: Stamp = {
      id: '1',
      playerId: 'player1',
      gameId: 'test-game',
      achievementType: 'level_reached',
      value: '10',
      timestamp: new Date(),
      verified: true,
    };

    expect(stamp.id).toBe('1');
    expect(stamp.verified).toBe(true);
    expect(stamp.timestamp).toBeInstanceOf(Date);
  });
});