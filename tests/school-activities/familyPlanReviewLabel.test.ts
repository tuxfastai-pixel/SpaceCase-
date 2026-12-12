import assert from 'node:assert/strict';
import test from 'node:test';
import {planOptionLabels,planReviewOptionLabel} from '../../app/parent/finance/planWords';

test('one actual instalment is labelled one payment despite the selected frequency',()=>{
  for(const option of ['MONTHLY','EVERY_TWO_MONTHS','TERM','HALF_YEAR'] as const){
    assert.equal(planReviewOptionLabel(option,1),'One payment');
    assert.equal(planReviewOptionLabel(option,2),planOptionLabels[option]);
  }
});

test('review-only wording preserves custom, Flexi and the original option labels',()=>{
  assert.equal(planReviewOptionLabel('CUSTOM',1),planOptionLabels.CUSTOM);
  assert.equal(planReviewOptionLabel('FLEXI',0),planOptionLabels.FLEXI);
  assert.equal(planOptionLabels.MONTHLY,'Each month');
});
