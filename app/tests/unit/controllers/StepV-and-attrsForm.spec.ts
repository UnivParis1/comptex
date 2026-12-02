import { assert, describe, it } from 'vitest';
import * as _ from 'lodash-es'
import { mount } from '@vue/test-utils'
import StepV from '@/controllers/StepV.vue';
import { flushPromises } from '../test_utils.ts';



const mountStepV = ({ attrs, v, v_pre = {}, initialStep = false }) => {
    return mount(StepV, {
        props: {
            step: { labels: { title: "Title1<>" } },
            attrs, all_attrs_flat: _.clone(attrs),
            v: _.clone(v), v_orig: _.clone(v), v_pre,
            stepName: 'foo',
            wanted_id: initialStep ? null : 'xxx',
        }, 
        global: {
            directives: {
                'on-submit': _ => {}, // ignore it
                'on-visible': _ => {}, // ignore it
            },
            stubs: { MyModalP: true, Homonyms: true, 'input-with-validity': true, 'radio-with-validity': true }
        },
    })

}

describe('StepV-and-attrsForm', () => {
    it('should render a minimal test', () => {
        const params = {
            attrs: { attr1: {} }, 
            v: { attr1: 'val1' }, 
            v_pre: {},
        }
        const wrapper = mountStepV(params)
        //
        const html = wrapper.html()
        assert.match(html, /<h2.*>Title1&lt;&gt;<\/h2>/, 'title')
        assert.deepEqual(_.omit(wrapper.find('input-with-validity-stub')?.attributes(), 'validity'), { name: 'attr1', modelvalue: 'val1', required: "true", step: "false", type: "text" });
    })

    it('renders', async () => {
        const choices = {
            default: 'print',
            oneOf: [
                { const: "print" },
                { const: "enroll", merge_patch_parent_properties: {
                    attr1: { readOnly: false, uiHidden: false },
                } },
            ],
        }
        const all_choices = {
            default: 'unchanged',
            oneOf: [
                ...choices.oneOf,
                { const: "unchanged" },
            ],
        }
        const params = {
            attrs: { 
                global_attr1: { readOnly: true, uiHidden: true,
                    if: 'truthy',
                    then: { merge_patch_parent_properties: { choice: all_choices } },
                },
                choice: choices,
                attr1: { readOnly: true, uiHidden: true },
            }, 
            v: { attr1: '', global_attr1: '', choice: '' }, 
            v_pre: {},
        }
        const wrapper = mountStepV(params)
        await flushPromises()
        const vm = wrapper.vm
        //
        const html = wrapper.html()
        assert.match(html, /<h2.*>Title1&lt;&gt;<\/h2>/, 'title')
        assert.deepEqual(vm.other_attrs.choice, choices)
        assert.deepEqual(vm.v.choice, 'print')
        assert.equal(wrapper.findAll('input-with-validity-stub').length, 0, "do not display input")

        // simulate merge homonyms sets global_attr1
        vm.v.global_attr1 = 'a'
        await flushPromises()
        assert.deepEqual(vm.other_attrs.choice, all_choices)
        assert.deepEqual(vm.v.choice, 'unchanged') // default changed :-)
        assert.equal(wrapper.findAll('input-with-validity-stub').length, 0, "do not display input")

        // set choice
        await wrapper.setProps({ v: { ...vm.v, choice: "enroll" } })
        await flushPromises()
        assert.deepEqual(_.omit(wrapper.find('input-with-validity-stub')?.attributes(), 'validity'), { name: 'attr1', modelvalue: '', required: "true", type: "text", disabled: "false", step: "false" });
    })
})


