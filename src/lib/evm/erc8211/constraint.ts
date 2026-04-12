/**
 * ERC-8211 Constraint Validator
 * Validates that resolved parameter values satisfy their inline constraints.
 * If any constraint fails, the batch MUST revert at that step.
 * All comparisons use bigint for precision with wei values.
 */

import type { BatchStep, ParameterConstraint, ConstraintFailure } from './types';

/** Result of validating a single constraint */
export interface ConstraintCheckResult {
  /** Whether the constraint passed */
  passes: boolean;
  /** The actual resolved value */
  resolvedValue: string;
  /** Description of what was expected */
  expected: string;
  /** Revert message from the constraint */
  revertMessage: string;
}

export class ConstraintValidator {
  /**
   * Validate a single resolved value against a constraint.
   * @param resolvedValue - The resolved parameter value (bigint as string)
   * @param constraint - The constraint to check
   * @returns ConstraintCheckResult indicating pass/fail
   */
  validate(resolvedValue: string, constraint: ParameterConstraint): ConstraintCheckResult {
    const resolved = BigInt(resolvedValue);
    const target = BigInt(constraint.value);
    let passes = false;
    let expected = '';

    switch (constraint.op) {
      case 'gte':
        passes = resolved >= target;
        expected = `>= ${constraint.value}`;
        break;
      case 'lte':
        passes = resolved <= target;
        expected = `<= ${constraint.value}`;
        break;
      case 'eq':
        passes = resolved === target;
        expected = `== ${constraint.value}`;
        break;
      case 'neq':
        passes = resolved !== target;
        expected = `!= ${constraint.value}`;
        break;
      case 'between': {
        const upper = BigInt(constraint.value2 ?? constraint.value);
        passes = resolved >= target && resolved <= upper;
        expected = `between ${constraint.value} and ${constraint.value2 ?? constraint.value}`;
        break;
      }
      default:
        throw new Error(`Unknown constraint operator: ${(constraint as ParameterConstraint).op}`);
    }

    return {
      passes,
      resolvedValue,
      expected,
      revertMessage: constraint.revertMessage,
    };
  }

  /**
   * Validate all constrained parameters in a batch step.
   * @param step - The batch step containing parameters
   * @param resolvedValues - Array of resolved values, one per parameter
   * @returns Array of ConstraintFailure for any failed constraints
   */
  validateAll(step: BatchStep, resolvedValues: string[]): ConstraintFailure[] {
    const failures: ConstraintFailure[] = [];

    for (let i = 0; i < step.parameters.length; i++) {
      const param = step.parameters[i];
      if (!param.constraint) continue;

      const resolved = resolvedValues[i];
      if (resolved === undefined) continue;

      const result = this.validate(resolved, param.constraint);
      if (!result.passes) {
        failures.push({
          stepIndex: 0, // caller sets the correct step index
          parameterIndex: i,
          resolvedValue: resolved,
          expectedConstraint: result.expected,
          revertMessage: result.revertMessage,
        });
      }
    }

    return failures;
  }
}
