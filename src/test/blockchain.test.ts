import { describe, it, expect } from 'vitest';
import {
  sha256,
  createGenesisBlock,
  appendBlock,
  verifyChainIntegrity,
  tamperBlockForDemo,
  generateDID,
} from '../features/blockchain/ledger';

describe('SHA-256 & Tamper-Evident Audit Ledger', () => {
  it('matches known FIPS 180-4 SHA-256 NIST test vectors', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('builds a valid cryptographically linked chain and verifies cleanly', () => {
    let chain = [createGenesisBlock(1_700_000_000_000)];
    chain = appendBlock(
      chain,
      { event: 'ID_ISSUED', summary: 'Issued tourist ID', destinationId: 'madurai' },
      1_700_000_010_000
    );
    chain = appendBlock(
      chain,
      { event: 'SOS_TRIGGERED', summary: 'Manual SOS panic', destinationId: 'madurai' },
      1_700_000_020_000
    );

    const res = verifyChainIntegrity(chain);
    expect(res.isValid).toBe(true);
    expect(res.totalBlocks).toBe(3);
    expect(res.failedBlockIndex).toBeNull();
  });

  it('detects payload tampering accurately at the corrupted block index', () => {
    let chain = [createGenesisBlock(1_700_000_000_000)];
    chain = appendBlock(chain, { event: 'CHECK_IN', summary: 'Safe check-in' }, 1_700_000_010_000);
    chain = appendBlock(chain, { event: 'SOS_TRIGGERED', summary: 'Alert' }, 1_700_000_020_000);

    const tampered = tamperBlockForDemo(chain, 1);
    const res = verifyChainIntegrity(tampered);

    expect(res.isValid).toBe(false);
    expect(res.failedBlockIndex).toBe(1);
    expect(res.errorDetails).toContain('Block #1');
  });

  it('generates deterministic region-scoped DIDs', () => {
    const didA = generateDID('madurai', 't-1', '2026');
    const didB = generateDID('tokyo', 't-1', '2026');
    expect(didA.startsWith('did:kavach:madurai:')).toBe(true);
    expect(didB.startsWith('did:kavach:tokyo:')).toBe(true);
    expect(didA).not.toBe(didB);
  });
});
