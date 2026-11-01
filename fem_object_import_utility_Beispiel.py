import os
import sys
# import six

from KratosMultiphysics import *
from KratosMultiphysics.LayerApplication import *
from KratosMultiphysics.StructuralApplication import *
from KratosMultiphysics.FiniteCellApplication import *
from KratosMultiphysics.MortarApplication import *
from KratosMultiphysics.SoilMechanicsApplication import *
kernel = Kernel()


def ImportTo(object_params, model, model_part, mesh_util, object_tying_util):

    if (object_params['class'] == "TBM"):

        object_name = object_params['name']
        object_path = object_params['path'] + "/" + object_params['name'] + ".gid/"
        print("import object " + object_name + " from " + object_path)
        sys.path.append(object_path)
        object_include = __import__(object_name+"_include")
        if "output_path" in object_params:
            output_path = object_params["output_path"]+"/"
        else:
            output_path = object_params["path"]+"/"+object_params["name"]+"/"
        model_object = object_include.Model(object_name, object_path, output_path)
        model_object.InitializeModel()
        model_object.WriteOutput(0.0)

        ### TESTING
        #partition_util.Partition(model_object.model_part.Elements, model.soil_elements)

        #########

        object_nodes = mesh_util.ImportNodes(model_part, model_object.model_part, \
                object_params['offset'][0], object_params['offset'][1], object_params['offset'][2], \
                object_params['rotation_center'][0], object_params['rotation_center'][1], object_params['rotation_angle'], \
                object_params['echo_level'])
        if not model == None:
            model.AddDofsForNodes(object_nodes)

        print("Import %d nodes from %s" % (len(object_nodes), object_name))

        if 'enable_object_nodal_forces' in object_params:
            # TODO read the nodal forces
            object_forces = {}

            # import the nodal force
            for node in object_nodes:
                fx = object_forces[node.Id][0]
                fy = object_forces[node.Id][1]
                fz = object_forces[node.Id][2]
                node.SetSolutionStepValue(FORCE_X, fx)
                node.SetSolutionStepValue(FORCE_Y, fy)
                node.SetSolutionStepValue(FORCE_Z, fz)

        gravity = Vector(3)
        gravity[0] = 0.0
        gravity[1] = 0.0
        gravity[2] = -9.81

        object_prop_id = object_params['prop_id']
        object_prop = model_part.Properties[object_prop_id]
        object_prop.SetValue(LAYER_NAME, object_params['prefix'])
        object_prop.SetValue(DENSITY, object_params['density'] )
        object_prop.SetValue(BODY_FORCE, ZeroVector(3) )
        if 'gravity' in object_params:
            object_prop.SetValue(GRAVITY, object_params['gravity'])
        else:
            object_prop.SetValue(GRAVITY, gravity)
        object_prop.SetValue(YOUNG_MODULUS, object_params['young_modulus'] )
        object_prop.SetValue(POISSON_RATIO, object_params['poisson_ratio'] )
        object_prop.SetValue(CONSTITUTIVE_LAW, Isotropic3D() )

        if object_params['mesh_type'] == 1: # hexahedra 8-node ###### mesh_typ ?
            object_elem_postfix = "3D8N"
            object_cond_postfix = "3D4N"
        elif object_params['mesh_type'] == 2: # hexahedra 20-node
            object_elem_postfix = "3D20N"
            object_cond_postfix = "3D8N"
        elif object_params['mesh_type'] == 3: # hexahedra 27-node
            object_elem_postfix = "3D27N"
            object_cond_postfix = "3D9N"

        object_elem_type = object_params['elem_type'] + object_elem_postfix
        new_object_elems = mesh_util.ImportElements(model_part, model_object.model_part.Elements, object_elem_type, object_prop, object_params['echo_level'])
        print("Import %d elements from %s" % (len(new_object_elems), object_name))

        #####importing layer- and element-sets
        if not model == None:
            map_id = {}
            for elem in new_object_elems:
                elem.Initialize(model_part.ProcessInfo)
                elem.Set(ACTIVE, False) # turn off by default
                elem.SetValue(IS_INACTIVE, True) # turn off by default
                map_id[elem.GetValue(OTHER_ID)] = elem.Id
            # for layer_name, elem_list in six.iteritems(model_object.layer_sets):
            for layer_name, elem_list in model_object.layer_sets.iteritems():
                if "shield//shield" in layer_name:
                    new_layer_name = object_params['prefix'] #+ "//" + layer_name.split("//")[1]
                    if not(new_layer_name in model.layer_sets):
                        model.layer_sets[new_layer_name] = []
                    for elem_id in elem_list:
                        model.layer_sets[new_layer_name].append(map_id[elem_id])      
            print("object layers: ", model.layer_sets.keys())


    # elif (object_params['class'] == "Building"):

    return object_nodes