$(document).ready(function (){
  console.info('Loading app resources');
	
	dhis2.period.format = 'yyyy-mm-dd';
  dhis2.period.calendar = $.calendars.instance('nepali');
  dhis2.period.generator = new dhis2.period.PeriodGenerator( dhis2.period.calendar, dhis2.period.format );
	dhis2.period.picker = new dhis2.period.DatePicker( dhis2.period.calendar, dhis2.period.format );
	
  var calendar = $.calendars.instance('nepali');
  var monthNames = calendar.local.monthNames;
  
	// Get the server date
	var serverDate;
	$.getJSON('../../../api/system/info').done(systemInfo => {
		serverDate = systemInfo.serverDate.substring(0, 10);
	});

	var ouGroupMap = {
    "operationalStatus":{"Functional":"", "Non-Functional":""},
    "publicPrivate":{"Public":"", "Private":""},
    "facilityType": {},
    "ownership": {}
  }

  var ouGroupInfo = {};
  var selectedOU = '';
  var submitMode = '';

	// Select organization unit
	var selectedOrgUnit;
	selection.setListenerFunction(function(e){
		//selectedOrgUnit = e;
		//var selectedOrgUnitName = document.getElementsByClassName("selected")[0].innerHTML;

    $.getJSON('../../../api/organisationUnits/'+e[0]+'?fields=id,name,shortName,description,openingDate,contactPerson,address,email,contact,geometry,code,level,parent[id,name,code]').done(ouinfo => {
      
      if(ouinfo['level'] == 5){
        // Ward Level
        $(".formview").hide();
        $(".nhfr-data").show();

        selectedOU = ouinfo['id'];
        submitMode = 'add';

        var parentId = ouinfo['parent']['id'];
        var parentCode = ouinfo['parent']['code'];
        var parentCode = ouinfo['parent']['name'].slice(0, 5);
        var ward = Number(ouinfo['name'].slice(-2));

        // get the data from nhfr
        $.getJSON('/hmisrest/nhfr.php?cbscode='+parentCode+'&ward='+ward).done(hflist => {
          $("#hflist").empty();
          $("#hflist").append("<option>Select Health Facility</option>");
          
          $.each(hflist, function(i, hf) {       
            var option = "<option data-custom='"+JSON.stringify(hf)+"' value='"+hf.hf_code+"'>"+hf.hf_name+"</option>";
            $("#hflist").append(option);
          });
        });

      }else if (ouinfo['level'] == 6){
        // Facility Level
        $(".nhfr-data").hide();
        $(".formview").show();
        submitMode = 'update';

        // Fill HF Basic Info
        $("#name").val(ouinfo['name']);
        $("#shortname").val(ouinfo['shortName']);
        $("#code").val(ouinfo['code']);
        $("#contact_person").val(ouinfo['contactPerson']);
        $("#address").val(ouinfo['address']);
        $("#phone").val(ouinfo['contact']);
        $("#email").val(ouinfo['email']);

        if(ouinfo['geometry'] != undefined){
          $("#latitude").val(ouinfo['geometry']['coordinates'][1]);
          $("#longitude").val(ouinfo['geometry']['coordinates'][0]);
        }
        

        // Check with NHFR data
        $.getJSON('/hmisrest/nhfr.php?hf_code='+ouinfo['code']).done(nhfrinfo => {
          if(nhfrinfo.length != 0){
            console.log(nhfrinfo[0]);
            var address = nhfrinfo[0]['municipalitys']['nameen'] + '-' + nhfrinfo[0]['ward'] + ', ' + nhfrinfo[0]['districts']['nameen'];

            if(nhfrinfo[0]['hf_name'] == ouinfo['name']){
              $('#name').css('border','2px solid green');
              $("#namehint").empty();
            }else{
              $('#name').css('border','2px solid red');
              $("#namehint").html(nhfrinfo[0]['hf_name']);
            }

            if(nhfrinfo[0]['hf_code'] == ouinfo['code']){
              $('#code').css('border','1px solid green');
              $("#codehint").empty();
            }else{
              $('#code').css('border','1px solid red');
              $("#codehint").html(nhfrinfo[0]['hf_code']);
            }

            if(nhfrinfo[0]['contact_person'] == ouinfo['contactPerson']){
              $('#contact_person').css('border','2px solid green');
              $("#contactpersonhint").empty();
            }else{
              $('#contact_person').css('border','2px solid red');
              $("#contactpersonhint").html(nhfrinfo[0]['contact_person']);
              alert('here');
            }

            if(nhfrinfo[0]['contact_person_phone'] == ouinfo['contact']){
              $('#phone').css('border','2px solid green');
              $("#phonehint").empty();
            }else{
              $('#phone').css('border','2px solid red');
              $("#phonehint").html(nhfrinfo[0]['contact_person_phone']);
            }

            if(nhfrinfo[0]['email'] == ouinfo['email']){
              $('#email').css('border','2px solid green');
              $("#emailhint").empty();
            }else{
              $('#email').css('border','2px solid red');
              $("#emailhint").html(nhfrinfo[0]['email']);
            }

            if(address == ouinfo['address']){
              $('#address').css('border','2px solid green');
              $("#addresshint").empty();
            }else{
              $('#address').css('border','2px solid red');
              $("#addresshint").html(address);
            }

            if(nhfrinfo[0]['latitude'] == ouinfo['geometry']['coordinates'][1]){
              $('#latitude').css('border','2px solid green');
              $("#lathint").empty();
            }else{
              $('#latitude').css('border','2px solid red');
              $("#lathint").html(nhfrinfo[0]['latitude']);
            }

            if(nhfrinfo[0]['longitude'] == ouinfo['geometry']['coordinates'][0]){
              $('#longitude').css('border','2px solid green');
              $("#lonhint").empty();
            }else{
              $('#longitude').css('border','2px solid red');
              $("#lonhint").html(nhfrinfo[0]['longitude']);
            }
          }else{
            $(".hint").empty();
          }
        });
        
      }else{
        $(".nhfr-data").hide();
        $(".formview").hide();
        console.log("Not supported here, please update through DHIS2 Maintenance App");
      }
	  });
	});

  $("#import").click(function(){
    $(".formview").show();
    var hfData = JSON.parse($("#hflist option:selected").attr("data-custom"));
    var address = hfData['municipalitys']['nameen'] + '-' + hfData['ward'] + ', ' + hfData['districts']['nameen']
    
    // Fill HF Basic Info for review
    $("#name").val(hfData['hf_name']);
    $("#shortname").val(hfData['hf_name'].substring(0, 50));
    $("#code").val(hfData['hf_code']);
    $("#contact_person").val(hfData['contact_person']);
    $("#address").val(address);
    $("#phone").val(hfData['contact_person_mobile']);
    $("#email").val(hfData['email']);
    $("#latitude").val(hfData['latitude']);
    $("#longitude").val(hfData['longitude']);
    
    $(".hint").empty();

    // Groupinfo
    ouGroupInfo['operationalStatus']= hfData['opstatus'];
    ouGroupInfo['publicPrivate'] = hfData['healthFacilityType']['type_name'];
    ouGroupInfo['facilityType'] = hfData['healthFacilityLevel']['name'];
    ouGroupInfo['ownership'] = hfData['ownerships']['name'];


  });
    
  $("#submit").click(function(){
    console.log(selectedOU);
    console.log(submitMode);

    // Form the DHIS2 JSON payload for Organisation Unit
    var ouInfo = {};
    ouInfo['parent'] = {"id":selectedOU};

    var geometry = {};
    geometry['type'] = 'Point';
    geometry['coordinates'] = [$("#longitude").val(), $("#latitude").val()];

    ouInfo['level'] = 6;
    ouInfo['name'] = $("#name").val();
    ouInfo['shortName'] = $("#shortname").val();
    ouInfo['code'] = $("#code").val();
    ouInfo['contactPerson'] = $("#contact_person").val();
    ouInfo['description'] = $("#description").val();
    ouInfo['address'] = $("#address").val();
    ouInfo['name'] = $("#address").val();
    ouInfo['phoneNumber'] = $("#phone").val();
    ouInfo['email'] = $("#email").val();
    ouInfo['geometry'] = geometry;
    ouInfo['openingDate'] = $("#openingdate").val(); //.toISOString().substring(0,10);

    // Add Health Facility in DHIS2 OU hierarchy
    console.log(ouInfo);
    


    // Group Update => POST /api/organisationUnitGroups/group_uid/organisationUnits/ou_uid
    console.log(ouGroupInfo);
  });
	
  $(".hint").click(function(){
    var value = $(this).html();
    console.log(value);
    $(this).prev('input').val(value);
  });

	// Organization Unit search
	$("#searchField").autocomplete({
		source: "../../../../dhis-web-commons/ouwt/getOrganisationUnitsByName.action",
		select: function(event,ui) {
			$("#searchField").val(ui.item.value);
			selection.findByName();
		}
	});
  
});